const crypto = require("crypto");
const express = require("express");
const { z } = require("zod");
const prisma = require("../lib/prisma");
const { getProductMap, getOrderRules } = require("../services/catalogService");
const { sendSuccess, sendError } = require("../utils/response");

const router = express.Router();

const singleItemSchema = z.object({
  item_id: z.string().min(1),
  quantity: z.number().int().min(1).max(1000),
  order_unit: z.enum(["unit", "box"]).optional(),
});

const snackBoxSchema = z.object({
  box_count: z
    .number()
    .int()
    .min(1, "Minimal 1 box")
    .max(1000, "Maksimal 1000 box"),
  budget_per_box: z
    .number()
    .min(5000, "Budget per box minimal Rp5.000")
    .max(100000, "Budget per box maksimal Rp100.000")
    .optional()
    .nullable(),
  items: z
    .array(
      z.object({
        item_id: z.string().min(1),
        qty_per_box: z.number().int().min(1).max(20),
      }),
    )
    .min(1, "Pilih minimal 1 isi snack box"),
});

const hantaranBoxSchema = z.object({
  box_count: z
    .number()
    .int()
    .min(1, "Minimal 1 box hantaran")
    .max(1000, "Maksimal 1000 box"),
  items: z
    .array(
      z.object({
        item_id: z.string().min(1),
        qty_per_box: z.number().int().min(1).max(10),
      }),
    )
    .min(1, "Pilih minimal 1 varian roti untuk box hantaran"),
});

const createOrderSchema = z
  .object({
    pickup_date: z
      .string()
      .regex(/^\d{4}-\d{2}-\d{2}$/, "Format tanggal wajib YYYY-MM-DD"),
    notes: z
      .string()
      .max(300, "Catatan maksimal 300 karakter")
      .optional()
      .default(""),
    single_items: z.array(singleItemSchema).optional().default([]),
    snack_boxes: z.array(snackBoxSchema).optional().default([]),
    hantaran_boxes: z.array(hantaranBoxSchema).optional().default([]),
  })
  .refine(
    (data) =>
      data.single_items.length > 0 ||
      data.snack_boxes.length > 0 ||
      data.hantaran_boxes.length > 0,
    {
      message:
        "Keranjang masih kosong. Pilih minimal 1 produk, box hantaran, atau paket snack box.",
    },
  );

function getTodayWibString() {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Jakarta" }).format(
    new Date(),
  );
}

function addDaysToYmd(ymd, days) {
  const [y, m, d] = ymd.split("-").map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d + days));
  return dt.toISOString().slice(0, 10);
}

function formatRupiah(amount) {
  return `Rp${Number(amount).toLocaleString("id-ID")}`;
}

function generateOrderCode(todayWib) {
  const datePart = todayWib.replace(/-/g, "");
  const randomSuffix = crypto.randomBytes(2).toString("hex").toUpperCase();
  return `DM-${datePart}-${randomSuffix}`;
}

// Menentukan harga & satuan efektif (menangani produk paket seperti DON-026, KUE-034, BOX-035 atau beli per box)
function resolveOrderPricing(product, requestedOrderUnit) {
  const isPrepackedMultiBox =
    !product.is_snackbox_eligible &&
    (product.box_quantity || 1) > 1 &&
    product.price_per_box != null;

  const useBoxPrice =
    product.price_per_box != null &&
    (requestedOrderUnit === "box" || isPrepackedMultiBox);

  if (useBoxPrice) {
    return {
      unitPrice: product.price_per_box,
      unitLabel: "box",
    };
  }

  return {
    unitPrice: product.price_per_unit,
    unitLabel: product.unit_label || "pcs",
  };
}

function buildWhatsappMessage({
  orderCode,
  pickupDate,
  totalAmount,
  dpAmount,
  singleItems,
  snackBoxes,
  hantaranBoxes = [],
  notes,
}) {
  const lines = [
    "Halo Toko Roti DimoDali, saya ingin memesan:",
    `No. Referensi: *${orderCode}*`,
    `Tanggal Pengambilan: *${pickupDate}*`,
    "",
  ];

  if (singleItems.length > 0) {
    lines.push("*Pesanan Menu / Paket:*");
    for (const item of singleItems) {
      lines.push(
        `- ${item.product_name}: ${item.quantity} ${item.unit_label} x ${formatRupiah(item.unit_price)} = ${formatRupiah(item.subtotal)}`,
      );
    }
    lines.push("");
  }

  if (hantaranBoxes.length > 0) {
    lines.push("*Pesanan Box Hantaran Roti Manis (Maks. 10 pcs/box):*");
    hantaranBoxes.forEach((box, idx) => {
      const isiList = box.contents
        .map((c) => `${c.product_name} (${c.qty_per_box}x)`)
        .join(", ");
      lines.push(
        `- Box Hantaran #${idx + 1}: *${box.box_count} box* (${box.total_pcs_per_box} pcs/box, ${formatRupiah(box.cost_per_box)}/box) = ${formatRupiah(box.total_cost)}`,
      );
      lines.push(`  Isi per box: ${isiList}`);
    });
    lines.push("");
  }

  if (snackBoxes.length > 0) {
    lines.push("*Paket Custom Snack Box:*");
    snackBoxes.forEach((box, idx) => {
      const isiList = box.contents
        .map((c) => `${c.product_name} (${c.qty_per_box}x)`)
        .join(", ");
      lines.push(
        `- Paket #${idx + 1}: *${box.box_count} box* (${formatRupiah(box.cost_per_box)}/box, termasuk dus ${formatRupiah(box.packaging_fee)}) = ${formatRupiah(box.total_cost)}`,
      );
      lines.push(`  Isi per box: ${isiList}`);
    });
    lines.push("");
  }

  lines.push(`*Total Estimasi: ${formatRupiah(totalAmount)}*`);
  if (dpAmount > 0) {
    lines.push(`*Wajib DP 50% (Pesanan >= Rp1.000.000): ${formatRupiah(dpAmount)}*`);
  }
  if (notes && notes.trim()) {
    lines.push(`Catatan: ${notes.trim()}`);
  }
  lines.push("", "Mohon konfirmasi ketersediaannya ya, terima kasih!");

  return lines.join("\n");
}

// POST /api/v1/orders
router.post("/", async (req, res, next) => {
  try {
    const parsed = createOrderSchema.safeParse(req.body);
    if (!parsed.success) {
      return sendError(
        res,
        400,
        "VALIDATION_ERROR",
        "Data pesanan tidak valid.",
        parsed.error.flatten(),
      );
    }

    const {
      pickup_date,
      notes,
      single_items,
      snack_boxes,
      hantaran_boxes,
    } = parsed.data;
    const productMap = getProductMap();
    const orderRules = getOrderRules();

    const packagingFeePerBox = orderRules?.snack_box?.box_packaging_fee ?? 1000;
    const minSnackBoxOrder = orderRules?.snack_box?.min_order ?? 20;

    const dbItems = [];
    const waSingleItems = [];
    const waSnackBoxes = [];
    const waHantaranBoxes = [];
    let totalAmount = 0;
    let requiredPoDays = 1; // Minimal global PO H-1
    let hasSnackboxInSingleItems = false;
    let hasRegularInSingleItems = false;

    // 1. Proses item satuan & paket jadi
    for (const reqItem of single_items) {
      const product = productMap.get(reqItem.item_id);
      if (!product) {
        return sendError(
          res,
          400,
          "PRODUCT_NOT_FOUND",
          `Produk dengan ID "${reqItem.item_id}" tidak ditemukan di katalog.`,
        );
      }

      if (product.is_available === false) {
        return sendError(
          res,
          400,
          "ITEM_UNAVAILABLE",
          `Produk "${product.name}" sedang tidak tersedia saat ini.`,
        );
      }

      const minOrderQty = product.min_order_po || 1;
      if (reqItem.quantity < minOrderQty) {
        return sendError(
          res,
          400,
          "MIN_ORDER_NOT_MET",
          `Pemesanan "${product.name}" minimal ${minOrderQty} ${product.unit_label || "pcs"}.`,
        );
      }

      requiredPoDays = Math.max(requiredPoDays, product.po_days || 1);
      if (product.category === "Paket Snack Box") {
        hasSnackboxInSingleItems = true;
      } else {
        hasRegularInSingleItems = true;
      }

      const { unitPrice, unitLabel } = resolveOrderPricing(
        product,
        reqItem.order_unit,
      );
      const subtotal = unitPrice * reqItem.quantity;
      totalAmount += subtotal;

      dbItems.push({
        item_group_id: null,
        product_id: product.item_id,
        product_name:
          unitLabel === "box" && !product.name.toLowerCase().includes("box") && !product.name.toLowerCase().includes("lusin")
            ? `${product.name} (1 Box)`
            : product.name,
        category: product.category,
        is_snackbox_item: product.category === "Paket Snack Box",
        box_count:
          product.category === "Paket Snack Box" ? reqItem.quantity : null,
        quantity: reqItem.quantity,
        unit_price: unitPrice,
        subtotal,
      });

      waSingleItems.push({
        product_name: product.name,
        quantity: reqItem.quantity,
        unit_label: unitLabel,
        unit_price: unitPrice,
        subtotal,
      });
    }

    // 2. Proses paket Custom Snack Box (min 20 box, PO min H-3, + dus Rp1.000/box)
    for (let i = 0; i < snack_boxes.length; i += 1) {
      const box = snack_boxes[i];

      if (box.box_count < minSnackBoxOrder) {
        return sendError(
          res,
          400,
          "MIN_ORDER_NOT_MET",
          `Custom Snack Box #${i + 1} minimal pemesanan ${minSnackBoxOrder} box.`,
        );
      }

      requiredPoDays = Math.max(requiredPoDays, 3);
      const groupId = `SB-${i + 1}`;
      let itemsCostPerBox = 0;
      const contents = [];

      for (const content of box.items) {
        const product = productMap.get(content.item_id);
        if (!product) {
          return sendError(
            res,
            400,
            "PRODUCT_NOT_FOUND",
            `Item snack box "${content.item_id}" tidak ditemukan di katalog.`,
          );
        }
        if (product.is_available === false) {
          return sendError(
            res,
            400,
            "ITEM_UNAVAILABLE",
            `Item snack box "${product.name}" sedang tidak tersedia.`,
          );
        }
        if (
          !product.is_snackbox_eligible ||
          product.category === "Paket Snack Box"
        ) {
          return sendError(
            res,
            400,
            "ITEM_NOT_ELIGIBLE",
            `Produk "${product.name}" tidak tersedia sebagai isian custom snack box.`,
          );
        }

        requiredPoDays = Math.max(requiredPoDays, product.po_days || 1);
      if (product.category === "Paket Snack Box") {
        hasSnackboxInSingleItems = true;
      } else {
        hasRegularInSingleItems = true;
      }

        const itemCostPerBox = product.price_per_unit * content.qty_per_box;
        itemsCostPerBox += itemCostPerBox;

        const totalQtySold = content.qty_per_box * box.box_count;
        const subtotal = product.price_per_unit * totalQtySold;

        dbItems.push({
          item_group_id: groupId,
          product_id: product.item_id,
          product_name: product.name,
          category: product.category,
          is_snackbox_item: true,
          box_count: box.box_count,
          quantity: totalQtySold,
          unit_price: product.price_per_unit,
          subtotal,
        });

        contents.push({
          product_name: product.name,
          qty_per_box: content.qty_per_box,
        });
      }

      // Tambahkan biaya dus box Rp1.000/box sesuai aturan toko
      const costPerBox = itemsCostPerBox + packagingFeePerBox;
      const packagingTotal = packagingFeePerBox * box.box_count;

      dbItems.push({
        item_group_id: groupId,
        product_id: "DUS-BOX",
        product_name: "Dus Kemasan Snack Box",
        category: "Kemasan",
        is_snackbox_item: true,
        box_count: box.box_count,
        quantity: box.box_count,
        unit_price: packagingFeePerBox,
        subtotal: packagingTotal,
      });

      if (box.budget_per_box != null && costPerBox > box.budget_per_box) {
        return sendError(
          res,
          400,
          "OVER_BUDGET",
          `Total isi Paket #${i + 1} termasuk dus (${formatRupiah(costPerBox)}/box) melebihi target budget (${formatRupiah(box.budget_per_box)}/box).`,
        );
      }

      const boxTotalCost = costPerBox * box.box_count;
      totalAmount += boxTotalCost;

      waSnackBoxes.push({
        box_count: box.box_count,
        cost_per_box: costPerBox,
        packaging_fee: packagingFeePerBox,
        total_cost: boxTotalCost,
        contents,
      });
    }

    // 2B. Proses Box Hantaran Roti Manis (min 1 box, maksimal 10 pcs/box, PO min H-1)
    for (let i = 0; i < hantaran_boxes.length; i += 1) {
      const box = hantaran_boxes[i];
      const totalPcsPerBox = box.items.reduce(
        (sum, item) => sum + item.qty_per_box,
        0,
      );

      if (totalPcsPerBox < 1 || totalPcsPerBox > 10) {
        return sendError(
          res,
          400,
          "HANTARAN_MAX_ITEMS_EXCEEDED",
          `Box Hantaran #${i + 1} maksimal berisi 10 pcs per box (saat ini ${totalPcsPerBox} pcs).`,
        );
      }

      const groupId = `HB-${i + 1}`;
      let costPerBox = 0;
      const contents = [];

      for (const content of box.items) {
        const product = productMap.get(content.item_id);
        if (!product) {
          return sendError(
            res,
            400,
            "PRODUCT_NOT_FOUND",
            `Item box hantaran "${content.item_id}" tidak ditemukan di katalog.`,
          );
        }
        if (product.is_available === false) {
          return sendError(
            res,
            400,
            "ITEM_UNAVAILABLE",
            `Item "${product.name}" sedang tidak tersedia.`,
          );
        }
        if (
          product.category !== "Roti Manis dan Pastry" ||
          !product.is_snackbox_eligible
        ) {
          return sendError(
            res,
            400,
            "ITEM_NOT_ELIGIBLE",
            `Produk "${product.name}" bukan varian roti manis satuan untuk Box Hantaran.`,
          );
        }

        requiredPoDays = Math.max(requiredPoDays, product.po_days || 1);
        costPerBox += product.price_per_unit * content.qty_per_box;

        const totalQtySold = content.qty_per_box * box.box_count;
        const subtotal = product.price_per_unit * totalQtySold;

        dbItems.push({
          item_group_id: groupId,
          product_id: product.item_id,
          product_name: product.name,
          category: product.category,
          is_snackbox_item: false,
          box_count: box.box_count,
          quantity: totalQtySold,
          unit_price: product.price_per_unit,
          subtotal,
        });

        contents.push({
          product_name: product.name,
          qty_per_box: content.qty_per_box,
        });
      }

      const boxTotalCost = costPerBox * box.box_count;
      totalAmount += boxTotalCost;

      waHantaranBoxes.push({
        box_count: box.box_count,
        total_pcs_per_box: totalPcsPerBox,
        cost_per_box: costPerBox,
        total_cost: boxTotalCost,
        contents,
      });
    }

    // 3. Validasi tanggal pengambilan sesuai aturan PO (H-1 atau H-3 jika ada Snack Box / kue basah)
    const todayWib = getTodayWibString();
    const earliestPickupDate = addDaysToYmd(todayWib, requiredPoDays);

    const parsedDate = new Date(`${pickup_date}T09:00:00+07:00`);
    if (Number.isNaN(parsedDate.getTime())) {
      return sendError(
        res,
        400,
        "INVALID_PICKUP_DATE",
        "Tanggal pengambilan tidak valid.",
      );
    }

    if (pickup_date < earliestPickupDate) {
      return sendError(
        res,
        400,
        "INVALID_PICKUP_DATE",
        `Tanggal pengambilan minimal H-${requiredPoDays} (paling cepat ${earliestPickupDate}).`,
      );
    }

    const hasSnackboxOrder = snack_boxes.length > 0 || hasSnackboxInSingleItems;
    const hasRegularOrder =
      hasRegularInSingleItems || hantaran_boxes.length > 0;
    const orderType =
      hasRegularOrder && hasSnackboxOrder
        ? "MIXED"
        : hasSnackboxOrder
          ? "SNACKBOX"
          : "SINGLE";

    // Aturan toko: total >= Rp1.000.000 wajib DP 50%
    const dpAmount = totalAmount >= 1000000 ? Math.round(totalAmount * 0.5) : 0;
    const orderCode = generateOrderCode(todayWib);

    // 4. Simpan ke Supabase PostgreSQL (tanpa PII pelanggan)
    const savedOrder = await prisma.order.create({
      data: {
        order_code: orderCode,
        order_type: orderType,
        total_amount: totalAmount,
        dp_amount: dpAmount,
        pickup_date: parsedDate,
        notes: notes.trim() || null,
        items: {
          create: dbItems,
        },
      },
    });

    // 5. Bangun tautan WhatsApp (wa.me)
    const waNumber = (
      process.env.ADMIN_WHATSAPP_NUMBER || "6281234567890"
    ).replace(/\D/g, "");
    const waMessage = buildWhatsappMessage({
      orderCode: savedOrder.order_code,
      pickupDate: pickup_date,
      totalAmount,
      dpAmount,
      singleItems: waSingleItems,
      snackBoxes: waSnackBoxes,
      hantaranBoxes: waHantaranBoxes,
      notes,
    });
    const whatsappUrl = `https://wa.me/${waNumber}?text=${encodeURIComponent(waMessage)}`;

    return sendSuccess(res, 201, "Order recorded and WhatsApp link generated", {
      order_id: savedOrder.id,
      order_code: savedOrder.order_code,
      order_type: savedOrder.order_type,
      pickup_date,
      required_po_days: requiredPoDays,
      total_amount: savedOrder.total_amount,
      dp_amount: savedOrder.dp_amount,
      whatsapp_message: waMessage,
      whatsapp_url: whatsappUrl,
    });
  } catch (err) {
    return next(err);
  }
});

module.exports = router;
