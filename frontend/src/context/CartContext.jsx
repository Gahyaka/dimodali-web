import { useCallback, useEffect, useMemo, useState } from "react";
import {
  addDaysToYmd,
  getTodayWibString,
  resolveProductPricing,
} from "../utils/orderUtils";
import { CartContext } from "./useCart";

const STORAGE_KEY = "dimodali_cart_v1";

function loadInitialCart() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return { singleItems: [], snackBoxes: [], hantaranBoxes: [] };
    const parsed = JSON.parse(raw);
    return {
      singleItems: Array.isArray(parsed.singleItems) ? parsed.singleItems : [],
      snackBoxes: Array.isArray(parsed.snackBoxes) ? parsed.snackBoxes : [],
      hantaranBoxes: Array.isArray(parsed.hantaranBoxes)
        ? parsed.hantaranBoxes
        : [],
    };
  } catch {
    return { singleItems: [], snackBoxes: [], hantaranBoxes: [] };
  }
}

export function CartProvider({ children }) {
  const initial = useMemo(() => loadInitialCart(), []);
  const [singleItems, setSingleItems] = useState(initial.singleItems);
  const [snackBoxes, setSnackBoxes] = useState(initial.snackBoxes);
  const [hantaranBoxes, setHantaranBoxes] = useState(initial.hantaranBoxes);
  const [toast, setToast] = useState(null);

  useEffect(() => {
    try {
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({ singleItems, snackBoxes, hantaranBoxes }),
      );
    } catch {
      // Ignore storage quota errors
    }
  }, [singleItems, snackBoxes, hantaranBoxes]);

  const showToast = useCallback((message, type = "success") => {
    setToast({ id: Date.now(), message, type });
  }, []);

  useEffect(() => {
    if (!toast) return undefined;
    const timer = setTimeout(() => setToast(null), 3200);
    return () => clearTimeout(timer);
  }, [toast]);

  const addSingleItem = useCallback(
    (product, qty = 1) => {
      const minQty = product.min_order_po || 1;
      const safeQty = Math.max(minQty, Number(qty) || minQty);
      const { orderUnit, unitPrice, unitLabel } = resolveProductPricing(product);

      setSingleItems((prev) => {
        const existingIdx = prev.findIndex(
          (i) => i.item_id === product.item_id && i.orderUnit === orderUnit,
        );
        if (existingIdx >= 0) {
          const updated = [...prev];
          updated[existingIdx] = {
            ...updated[existingIdx],
            quantity: updated[existingIdx].quantity + safeQty,
          };
          return updated;
        }
        return [
          ...prev,
          {
            item_id: product.item_id,
            name: product.name,
            category: product.category,
            unitPrice,
            unitLabel,
            orderUnit,
            quantity: safeQty,
            poDays: product.po_days || 1,
            minOrderPo: minQty,
            imageUrl: product.image_url || "",
          },
        ];
      });

      showToast(`${product.name} (${safeQty} ${unitLabel}) ditambahkan ke pesanan.`);
    },
    [showToast],
  );

  const updateSingleQty = useCallback((itemId, nextQty) => {
    setSingleItems((prev) =>
      prev.map((item) => {
        if (item.item_id !== itemId) return item;
        const clamped = Math.max(item.minOrderPo || 1, Math.min(1000, nextQty));
        return { ...item, quantity: clamped };
      }),
    );
  }, []);

  const removeSingleItem = useCallback(
    (itemId) => {
      setSingleItems((prev) => prev.filter((item) => item.item_id !== itemId));
      showToast("Produk dihapus dari rincian pesanan.", "info");
    },
    [showToast],
  );

  const addSnackBox = useCallback(
    (boxConfig) => {
      const id = `SB-${Date.now()}`;
      setSnackBoxes((prev) => [...prev, { id, ...boxConfig }]);
      showToast(
        `${boxConfig.title || "Paket Custom Snack Box"} (${boxConfig.boxCount} box) ditambahkan ke pesanan.`,
      );
    },
    [showToast],
  );

  const updateSnackBoxCount = useCallback((boxId, nextCount) => {
    setSnackBoxes((prev) =>
      prev.map((box) => {
        if (box.id !== boxId) return box;
        const clamped = Math.max(box.minOrder || 20, Math.min(1000, nextCount));
        return { ...box, boxCount: clamped };
      }),
    );
  }, []);

  const removeSnackBox = useCallback(
    (boxId) => {
      setSnackBoxes((prev) => prev.filter((box) => box.id !== boxId));
      showToast("Paket snack box dihapus dari rincian pesanan.", "info");
    },
    [showToast],
  );

  const addHantaranBox = useCallback(
    (boxConfig) => {
      const id = `HB-${Date.now()}`;
      setHantaranBoxes((prev) => [...prev, { id, ...boxConfig }]);
      showToast(
        `${boxConfig.title || "Box Hantaran Roti Manis"} (${boxConfig.boxCount} box) ditambahkan ke pesanan.`,
      );
    },
    [showToast],
  );

  const updateHantaranBoxCount = useCallback((boxId, nextCount) => {
    setHantaranBoxes((prev) =>
      prev.map((box) => {
        if (box.id !== boxId) return box;
        const clamped = Math.max(1, Math.min(1000, nextCount));
        return { ...box, boxCount: clamped };
      }),
    );
  }, []);

  const removeHantaranBox = useCallback(
    (boxId) => {
      setHantaranBoxes((prev) => prev.filter((box) => box.id !== boxId));
      showToast("Box hantaran dihapus dari rincian pesanan.", "info");
    },
    [showToast],
  );

  const clearCart = useCallback(() => {
    setSingleItems([]);
    setSnackBoxes([]);
    setHantaranBoxes([]);
  }, []);

  const totals = useMemo(() => {
    const singleItemsTotal = singleItems.reduce(
      (sum, item) => sum + item.unitPrice * item.quantity,
      0,
    );
    const snackBoxesTotal = snackBoxes.reduce(
      (sum, box) => sum + box.costPerBox * box.boxCount,
      0,
    );
    const hantaranBoxesTotal = hantaranBoxes.reduce(
      (sum, box) => sum + box.costPerBox * box.boxCount,
      0,
    );
    const grandTotal = singleItemsTotal + snackBoxesTotal + hantaranBoxesTotal;
    const dpAmount = grandTotal >= 1000000 ? Math.round(grandTotal * 0.5) : 0;

    let requiredPoDays = 1;
    for (const item of singleItems) {
      requiredPoDays = Math.max(requiredPoDays, item.poDays || 1);
    }
    for (const box of hantaranBoxes) {
      for (const c of box.contents) {
        requiredPoDays = Math.max(requiredPoDays, c.poDays || 1);
      }
    }
    if (snackBoxes.length > 0) {
      requiredPoDays = Math.max(requiredPoDays, 3);
      for (const box of snackBoxes) {
        for (const c of box.contents) {
          requiredPoDays = Math.max(requiredPoDays, c.poDays || 1);
        }
      }
    }

    const todayWib = getTodayWibString();
    const earliestPickupDate = addDaysToYmd(todayWib, requiredPoDays);

    return {
      cartCount: singleItems.length + snackBoxes.length + hantaranBoxes.length,
      singleItemsTotal,
      snackBoxesTotal,
      hantaranBoxesTotal,
      grandTotal,
      dpAmount,
      requiredPoDays,
      todayWib,
      earliestPickupDate,
    };
  }, [singleItems, snackBoxes, hantaranBoxes]);

  const value = useMemo(
    () => ({
      singleItems,
      snackBoxes,
      hantaranBoxes,
      addSingleItem,
      updateSingleQty,
      removeSingleItem,
      addSnackBox,
      updateSnackBoxCount,
      removeSnackBox,
      addHantaranBox,
      updateHantaranBoxCount,
      removeHantaranBox,
      clearCart,
      toast,
      showToast,
      dismissToast: () => setToast(null),
      ...totals,
    }),
    [
      singleItems,
      snackBoxes,
      hantaranBoxes,
      addSingleItem,
      updateSingleQty,
      removeSingleItem,
      addSnackBox,
      updateSnackBoxCount,
      removeSnackBox,
      addHantaranBox,
      updateHantaranBoxCount,
      removeHantaranBox,
      clearCart,
      toast,
      showToast,
      totals,
    ],
  );

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}
