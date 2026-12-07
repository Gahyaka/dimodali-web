export function formatRupiah(amount) {
  const numeric = Number(amount) || 0;
  return `Rp${numeric.toLocaleString("id-ID")}`;
}

export function getTodayWibString() {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Jakarta",
  }).format(new Date());
}

export function addDaysToYmd(ymd, days) {
  const [year, month, day] = ymd.split("-").map(Number);
  const dt = new Date(Date.UTC(year, month - 1, day + days));
  return dt.toISOString().slice(0, 10);
}

export function formatIndonesianDate(ymd) {
  if (!ymd || !/^\d{4}-\d{2}-\d{2}$/.test(ymd)) return "-";
  const [year, month, day] = ymd.split("-").map(Number);
  const months = [
    "Jan",
    "Feb",
    "Mar",
    "Apr",
    "Mei",
    "Jun",
    "Jul",
    "Agu",
    "Sep",
    "Okt",
    "Nov",
    "Des",
  ];
  return `${day} ${months[month - 1]} ${year}`;
}

export function resolveProductPricing(product) {
  const isPrepackedMultiBox =
    !product.is_snackbox_eligible &&
    (product.box_quantity || 1) > 1 &&
    product.price_per_box != null;

  if (isPrepackedMultiBox) {
    return {
      orderUnit: "box",
      unitPrice: product.price_per_box,
      unitLabel: "box",
    };
  }

  return {
    orderUnit: "unit",
    unitPrice: product.price_per_unit,
    unitLabel: product.unit_label || "pcs",
  };
}

export function buildPreviewWhatsappMessage({
  orderCode = "(otomatis dibuat saat checkout)",
  pickupDate,
  notes,
  singleItems,
  snackBoxes,
  hantaranBoxes = [],
  totalAmount,
  dpAmount,
}) {
  const lines = [
    "Halo Toko Roti DimoDali, saya ingin memesan:",
    `No. Referensi: *${orderCode}*`,
    `Tanggal Pengambilan: *${pickupDate || "-"}*`,
    "",
  ];

  if (singleItems.length > 0) {
    lines.push("*Pesanan Menu / Paket:*");
    for (const item of singleItems) {
      const subtotal = item.unitPrice * item.quantity;
      lines.push(
        `- ${item.name}: ${item.quantity} ${item.unitLabel} x ${formatRupiah(item.unitPrice)} = ${formatRupiah(subtotal)}`,
      );
    }
    lines.push("");
  }

  if (hantaranBoxes.length > 0) {
    lines.push("*Pesanan Box Hantaran Roti Manis (Maks. 10 pcs/box):*");
    hantaranBoxes.forEach((box, idx) => {
      const isiList = box.contents
        .map((c) => `${c.name} (${c.qtyPerBox}x)`)
        .join(", ");
      const boxTotal = box.costPerBox * box.boxCount;
      lines.push(
        `- Box Hantaran #${idx + 1}: *${box.boxCount} box* (${box.totalPcsPerBox} pcs/box, ${formatRupiah(box.costPerBox)}/box) = ${formatRupiah(boxTotal)}`,
      );
      lines.push(`  Isi per box: ${isiList}`);
    });
    lines.push("");
  }

  if (snackBoxes.length > 0) {
    lines.push("*Paket Custom Snack Box:*");
    snackBoxes.forEach((box, idx) => {
      const isiList = box.contents
        .map((c) => `${c.name} (${c.qtyPerBox}x)`)
        .join(", ");
      const boxTotal = box.costPerBox * box.boxCount;
      lines.push(
        `- Paket #${idx + 1}: *${box.boxCount} box* (${formatRupiah(box.costPerBox)}/box, termasuk dus ${formatRupiah(box.packagingFee)}) = ${formatRupiah(boxTotal)}`,
      );
      lines.push(`  Isi per box: ${isiList}`);
    });
    lines.push("");
  }

  lines.push(`*Total Estimasi: ${formatRupiah(totalAmount)}*`);
  if (dpAmount > 0) {
    lines.push(
      `*Wajib DP 50% (Pesanan >= Rp1.000.000): ${formatRupiah(dpAmount)}*`,
    );
  }
  if (notes && notes.trim()) {
    lines.push(`Catatan: ${notes.trim()}`);
  }
  lines.push("", "Mohon konfirmasi ketersediaannya ya, terima kasih!");

  return lines.join("\n");
}
