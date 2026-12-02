"use client";

import { useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useState } from "react";
import {
  formatNumberId,
  formatRupiah,
  INITIAL_DEMO_CART,
} from "@/lib/menu-data";
import type {
  AdminIngredientRecord,
  AdminMenuRecord,
  InventorySnapshot,
} from "@/types/admin";
import type { SessionPayload, UserRole } from "@/types/auth";
import type {
  CartItem,
  MenuCategory,
  PaymentMethod,
  ReceiptData,
} from "@/types/pos";

const CATEGORIES: Array<"Semua" | MenuCategory> = [
  "Semua",
  "Espresso Based",
  "Non-Coffee",
  "Pastry",
];

const ROLE_LABELS: Record<UserRole, string> = {
  kasir: "KASIR",
  admin: "ADMIN",
  manajer: "MANAJER",
};

function CoffeeCupIcon({ className = "h-5 w-5" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.8}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      <path d="M17 8h1a4 4 0 1 1 0 8h-1" />
      <path d="M3 8h14v9a4 4 0 0 1-4 4H7a4 4 0 0 1-4-4Z" />
      <line x1="6" y1="2" x2="6" y2="4" />
      <line x1="10" y1="2" x2="10" y2="4" />
      <line x1="14" y1="2" x2="14" y2="4" />
    </svg>
  );
}

function SearchIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.8}
      strokeLinecap="round"
      strokeLinejoin="round"
      className="h-4 w-4 text-neutral-400"
      aria-hidden="true"
    >
      <circle cx="11" cy="11" r="8" />
      <path d="m21 21-4.3-4.3" />
    </svg>
  );
}

function LogoutIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.8}
      strokeLinecap="round"
      strokeLinejoin="round"
      className="h-4 w-4"
      aria-hidden="true"
    >
      <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
      <polyline points="16 17 21 12 16 7" />
      <line x1="21" y1="12" x2="9" y2="12" />
    </svg>
  );
}

function TrashIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.8}
      strokeLinecap="round"
      strokeLinejoin="round"
      className="h-3.5 w-3.5"
      aria-hidden="true"
    >
      <path d="M3 6h18" />
      <path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6" />
      <path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2" />
    </svg>
  );
}

function CashIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.8}
      strokeLinecap="round"
      strokeLinejoin="round"
      className="h-4 w-4"
      aria-hidden="true"
    >
      <rect width="20" height="12" x="2" y="6" rx="2" />
      <circle cx="12" cy="12" r="2" />
      <path d="M6 12h.01M18 12h.01" />
    </svg>
  );
}

function QrIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.8}
      strokeLinecap="round"
      strokeLinejoin="round"
      className="h-4 w-4"
      aria-hidden="true"
    >
      <rect width="5" height="5" x="3" y="3" rx="1" />
      <rect width="5" height="5" x="16" y="3" rx="1" />
      <rect width="5" height="5" x="3" y="16" rx="1" />
      <path d="M21 16h-3a2 2 0 0 0-2 2v3" />
      <path d="M21 21v.01" />
      <path d="M12 7v3a2 2 0 0 1-2 2H7" />
      <path d="M3 12h.01" />
      <path d="M12 3h.01" />
      <path d="M12 16v.01" />
      <path d="M16 12h1" />
      <path d="M21 12v.01" />
      <path d="M12 21v-1" />
    </svg>
  );
}

function ReceiptIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.8}
      strokeLinecap="round"
      strokeLinejoin="round"
      className="h-4 w-4"
      aria-hidden="true"
    >
      <path d="M4 2v20l2-1 2 1 2-1 2 1 2-1 2 1 2-1 2 1V2l-2 1-2-1-2 1-2-1-2 1-2-1-2 1Z" />
      <path d="M8 7h8" />
      <path d="M8 11h8" />
      <path d="M8 15h5" />
    </svg>
  );
}

function notifyInventorySync() {
  if (typeof BroadcastChannel !== "undefined") {
    const channel = new BroadcastChannel("kaferid-inventory");
    channel.postMessage({ type: "updated" });
    channel.close();
  }
}

function reconcileCartWithMenus(
  currentCart: CartItem[],
  menus: AdminMenuRecord[]
): CartItem[] {
  const menuMap = new Map(menus.map((m) => [m.id, m]));
  return currentCart
    .map((entry) => {
      const latest = menuMap.get(entry.menuId);
      if (!latest || latest.status === "Habis" || latest.stock <= 0) {
        return null;
      }
      return {
        menuId: latest.id,
        name: latest.name,
        category: latest.category,
        unitPrice: latest.price,
        quantity: Math.min(entry.quantity, latest.stock),
      };
    })
    .filter((entry): entry is CartItem => entry !== null);
}

export default function PosWorkspace({
  session,
  initialSnapshot,
}: {
  session: SessionPayload;
  initialSnapshot: InventorySnapshot;
}) {
  const router = useRouter();
  const [menus, setMenus] = useState<AdminMenuRecord[]>(() =>
    initialSnapshot.records.filter(
      (item): item is AdminMenuRecord => item.kind === "menu"
    )
  );
  const [ingredients, setIngredients] = useState<AdminIngredientRecord[]>(() =>
    initialSnapshot.records.filter(
      (item): item is AdminIngredientRecord => item.kind === "bahan"
    )
  );
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState<
    "Semua" | MenuCategory
  >("Semua");
  const [cart, setCart] = useState<CartItem[]>(() =>
    reconcileCartWithMenus(
      INITIAL_DEMO_CART,
      initialSnapshot.records.filter(
        (item): item is AdminMenuRecord => item.kind === "menu"
      )
    )
  );
  const [orderSeq, setOrderSeq] = useState(24);
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>("tunai");
  const [cashInput, setCashInput] = useState("100000");
  const [statusMessage, setStatusMessage] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);
  const [lastReceipt, setLastReceipt] = useState<ReceiptData | null>(null);
  const [showReceiptModal, setShowReceiptModal] = useState(false);
  const [isCheckingOut, setIsCheckingOut] = useState(false);
  const [isLoggingOut, setIsLoggingOut] = useState(false);

  const applySnapshot = useCallback((snapshot: InventorySnapshot) => {
    const latestMenus = snapshot.records.filter(
      (item): item is AdminMenuRecord => item.kind === "menu"
    );
    const latestIngredients = snapshot.records.filter(
      (item): item is AdminIngredientRecord => item.kind === "bahan"
    );
    setMenus(latestMenus);
    setIngredients(latestIngredients);
    setCart((prev) => reconcileCartWithMenus(prev, latestMenus));
  }, []);

  const syncMenusFromServer = useCallback(async () => {
    try {
      const response = await fetch("/api/inventory", { cache: "no-store" });
      if (!response.ok) return;
      const snapshot = (await response.json()) as InventorySnapshot;
      applySnapshot(snapshot);
    } catch {
      // Abaikan sementara jika offline/jaringan terputus
    }
  }, [applySnapshot]);

  useEffect(() => {
    const intervalId = window.setInterval(syncMenusFromServer, 4000);
    const handleFocus = () => {
      void syncMenusFromServer();
    };
    window.addEventListener("focus", handleFocus);

    let channel: BroadcastChannel | null = null;
    if (typeof BroadcastChannel !== "undefined") {
      channel = new BroadcastChannel("kaferid-inventory");
      channel.onmessage = () => {
        void syncMenusFromServer();
      };
    }

    return () => {
      window.clearInterval(intervalId);
      window.removeEventListener("focus", handleFocus);
      channel?.close();
    };
  }, [syncMenusFromServer]);

  const orderNumber = `#TRX-780-${String(orderSeq).padStart(3, "0")}`;

  const filteredMenu = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    return menus.filter((item) => {
      const matchesCategory =
        selectedCategory === "Semua" || item.category === selectedCategory;
      const matchesQuery =
        !query ||
        item.name.toLowerCase().includes(query) ||
        item.category.toLowerCase().includes(query);
      return matchesCategory && matchesQuery;
    });
  }, [menus, searchQuery, selectedCategory]);

  const totalItemsInCart = useMemo(
    () => cart.reduce((sum, item) => sum + item.quantity, 0),
    [cart]
  );

  const subtotal = useMemo(
    () => cart.reduce((sum, item) => sum + item.unitPrice * item.quantity, 0),
    [cart]
  );
  const tax = Math.round(subtotal * 0.1);
  const total = subtotal + tax;

  const numericCash = Number(cashInput.replace(/\D/g, "")) || 0;
  const change = paymentMethod === "tunai" ? numericCash - total : 0;

  const remainingIngredientsMap = useMemo(() => {
    const map = new Map<string, number>();
    for (const ing of ingredients) {
      map.set(ing.id, ing.stock);
    }
    for (const cartEntry of cart) {
      const menuRef = menus.find((m) => m.id === cartEntry.menuId);
      for (const line of menuRef?.recipe ?? []) {
        const current = map.get(line.ingredientId);
        if (current !== undefined) {
          map.set(
            line.ingredientId,
            Math.max(0, current - line.quantity * cartEntry.quantity)
          );
        }
      }
    }
    return map;
  }, [ingredients, cart, menus]);

  const getRemainingStock = (item: AdminMenuRecord): number => {
    if (item.status === "Habis") return 0;
    const inCartQty =
      cart.find((entry) => entry.menuId === item.id)?.quantity ?? 0;
    let available = Math.max(0, item.stock - inCartQty);

    for (const line of item.recipe ?? []) {
      if (line.quantity <= 0) continue;
      const remIng = remainingIngredientsMap.get(line.ingredientId);
      if (remIng !== undefined) {
        available = Math.min(available, Math.floor(remIng / line.quantity));
      }
    }
    return available;
  };

  const handleAddToCart = (item: AdminMenuRecord) => {
    if (getRemainingStock(item) <= 0) return;
    setStatusMessage(null);
    setCart((prev) => {
      const existing = prev.find((entry) => entry.menuId === item.id);
      if (existing) {
        return prev.map((entry) =>
          entry.menuId === item.id
            ? { ...entry, quantity: entry.quantity + 1 }
            : entry
        );
      }
      return [
        ...prev,
        {
          menuId: item.id,
          name: item.name,
          category: item.category,
          unitPrice: item.price,
          quantity: 1,
        },
      ];
    });
  };

  const handleUpdateQty = (menuId: string, delta: number) => {
    setStatusMessage(null);
    const menu = menus.find((m) => m.id === menuId);
    if (!menu) return;

    setCart((prev) =>
      prev
        .map((entry) => {
          if (entry.menuId !== menuId) return entry;
          const nextQty = entry.quantity + delta;
          if (delta > 0 && getRemainingStock(menu) <= 0) {
            return entry;
          }
          return { ...entry, quantity: nextQty };
        })
        .filter((entry) => entry.quantity > 0)
    );
  };

  const handleRemoveItem = (menuId: string) => {
    setStatusMessage(null);
    setCart((prev) => prev.filter((entry) => entry.menuId !== menuId));
  };

  const handlePayOrder = async () => {
    setStatusMessage(null);

    if (cart.length === 0) {
      setStatusMessage({
        type: "error",
        text: "Keranjang masih kosong. Pilih menu terlebih dahulu.",
      });
      return;
    }

    if (paymentMethod === "tunai" && numericCash < total) {
      setStatusMessage({
        type: "error",
        text: `Uang diterima kurang ${formatRupiah(total - numericCash)}.`,
      });
      return;
    }

    setIsCheckingOut(true);
    try {
      const response = await fetch("/api/pos/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          items: cart.map((item) => ({
            menuId: item.menuId,
            quantity: item.quantity,
          })),
        }),
      });

      const data = (await response.json()) as {
        error?: string;
        snapshot?: InventorySnapshot;
      };

      if (!response.ok || !data.snapshot) {
        setStatusMessage({
          type: "error",
          text: data.error ?? "Gagal memproses pembayaran.",
        });
        void syncMenusFromServer();
        return;
      }

      const paidAt = new Date().toLocaleString("id-ID", {
        dateStyle: "medium",
        timeStyle: "short",
      });

      const receipt: ReceiptData = {
        orderNumber,
        cashierName: session.name,
        items: cart,
        subtotal,
        tax,
        total,
        paymentMethod,
        cashReceived: paymentMethod === "tunai" ? numericCash : total,
        change: paymentMethod === "tunai" ? numericCash - total : 0,
        paidAt,
      };

      applySnapshot(data.snapshot);
      setLastReceipt(receipt);
      setShowReceiptModal(true);
      setCart([]);
      setCashInput("");
      setOrderSeq((prev) => prev + 1);
      setStatusMessage({
        type: "success",
        text: `Pembayaran ${receipt.orderNumber} (${formatRupiah(
          receipt.total
        )}) lunas!`,
      });
      notifyInventorySync();
    } catch {
      setStatusMessage({
        type: "error",
        text: "Tidak dapat terhubung ke server.",
      });
    } finally {
      setIsCheckingOut(false);
    }
  };

  const handleOpenReceipt = () => {
    if (lastReceipt) {
      setShowReceiptModal(true);
      return;
    }

    if (cart.length === 0) {
      setStatusMessage({
        type: "error",
        text: "Belum ada pesanan untuk dicetak struknya.",
      });
      return;
    }

    setLastReceipt({
      orderNumber,
      cashierName: session.name,
      items: cart,
      subtotal,
      tax,
      total,
      paymentMethod,
      cashReceived: paymentMethod === "tunai" ? numericCash : total,
      change: paymentMethod === "tunai" ? Math.max(0, numericCash - total) : 0,
      paidAt: new Date().toLocaleString("id-ID", {
        dateStyle: "medium",
        timeStyle: "short",
      }),
    });
    setShowReceiptModal(true);
  };

  const handleLogout = async () => {
    setIsLoggingOut(true);
    try {
      await fetch("/api/auth/logout", { method: "POST" });
      router.push("/");
      router.refresh();
    } finally {
      setIsLoggingOut(false);
    }
  };

  return (
    <div className="flex min-h-screen flex-col bg-[#F7F5F0] text-[#1E1E1E]">
      {/* Header Dark Navy POS */}
      <header className="sticky top-0 z-20 flex flex-wrap items-center justify-between gap-3 bg-[#132030] px-5 py-3.5 text-white shadow-sm sm:px-7">
        <div className="flex items-center gap-3.5">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#F4EFE6] text-[#4A2B16]">
            <CoffeeCupIcon />
          </div>
          <div>
            <p className="text-[10px] font-semibold tracking-[0.16em] text-slate-400 uppercase">
              Point of Sale
            </p>
            <h1 className="text-base font-bold tracking-tight text-white">
              POS Coffee Shop
            </h1>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <span className="inline-flex items-center gap-2 rounded-full border border-[#1E6B5C] bg-[#103933] px-3.5 py-1.5 text-xs font-semibold text-[#4ADE80]">
            <span className="h-2 w-2 rounded-full bg-[#22C55E]" />
            Online
          </span>

          <span className="rounded-full border border-[#304769] bg-[#1F314D] px-3.5 py-1.5 text-xs font-semibold text-slate-200">
            Peran: {ROLE_LABELS[session.role]}
          </span>

          <button
            type="button"
            onClick={handleLogout}
            disabled={isLoggingOut}
            className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-white/15 bg-[#1B2A3F] px-3.5 py-1.5 text-xs font-semibold text-slate-100 transition hover:bg-[#273B57] disabled:cursor-not-allowed disabled:opacity-60"
          >
            <LogoutIcon />
            <span>{isLoggingOut ? "Keluar..." : "Keluar"}</span>
          </button>
        </div>
      </header>

      {/* Main Split Workspace */}
      <main className="grid flex-1 grid-cols-1 lg:grid-cols-12">
        {/* Kiri: Katalog Menu */}
        <section
          aria-label="Katalog Menu"
          className="px-5 py-6 sm:px-8 lg:col-span-7 xl:col-span-8"
        >
          <div className="flex items-start justify-between gap-4">
            <div>
              <p className="text-[11px] font-bold tracking-[0.14em] text-[#8B6F56] uppercase">
                Katalog Menu
              </p>
              <h2 className="mt-0.5 text-xl font-bold text-[#1E1E1E] sm:text-2xl">
                Pilih pesanan pelanggan
              </h2>
            </div>
            <span className="rounded-lg bg-[#EAE5DC] px-3 py-1.5 text-xs font-semibold text-[#6A5A4E]">
              {filteredMenu.length} Item
            </span>
          </div>

          {/* Search Input */}
          <div className="relative mt-5">
            <span className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-4">
              <SearchIcon />
            </span>
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Cari menu..."
              className="w-full rounded-xl border border-neutral-200/90 bg-white py-3 pr-4 pl-10 text-sm text-neutral-800 placeholder:text-neutral-400 shadow-[0_2px_10px_rgba(0,0,0,0.02)] transition focus:border-[#4A2B16] focus:ring-2 focus:ring-[#4A2B16]/15 focus:outline-none"
            />
          </div>

          {/* Filter Kategori */}
          <div className="mt-4 flex flex-wrap gap-2">
            {CATEGORIES.map((category) => {
              const active = selectedCategory === category;
              return (
                <button
                  key={category}
                  type="button"
                  onClick={() => setSelectedCategory(category)}
                  className={`cursor-pointer rounded-xl px-4 py-2 text-xs font-semibold transition ${
                    active
                      ? "bg-[#4A2B16] text-white shadow-xs"
                      : "bg-[#EEEAE2] text-[#5C4F43] hover:bg-[#E4DFD4]"
                  }`}
                >
                  {category}
                </button>
              );
            })}
          </div>

          {/* Grid Kartu Menu */}
          {filteredMenu.length === 0 ? (
            <div className="mt-8 rounded-2xl border border-dashed border-neutral-300 bg-white/70 p-10 text-center text-sm text-neutral-500">
              Menu &ldquo;{searchQuery}&rdquo; tidak ditemukan.
            </div>
          ) : (
            <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
              {filteredMenu.map((item) => {
                const remainingStock = getRemainingStock(item);
                const isOutOfStock = remainingStock <= 0;

                return (
                  <article
                    key={item.id}
                    className="group overflow-hidden rounded-2xl border border-neutral-200/75 bg-white p-2.5 shadow-[0_6px_20px_-8px_rgba(45,30,18,0.08)] transition hover:-translate-y-0.5 hover:shadow-[0_12px_24px_-10px_rgba(45,30,18,0.14)]"
                  >
                    <div
                      className="relative flex h-32 items-center justify-center overflow-hidden rounded-xl transition"
                      style={{
                        backgroundColor: isOutOfStock
                          ? "#CECCC8"
                          : item.bannerBg,
                      }}
                    >
                      <span
                        aria-hidden="true"
                        className="pointer-events-none absolute -top-6 -right-6 h-20 w-20 rounded-full border border-white/15"
                      />
                      <span
                        aria-hidden="true"
                        className="pointer-events-none absolute -bottom-7 -left-7 h-20 w-20 rounded-full border border-white/15"
                      />

                      <span className="font-serif text-3xl font-semibold tracking-wider text-white/95 italic select-none">
                        {item.code}
                      </span>

                      {!isOutOfStock && (
                        <button
                          type="button"
                          onClick={() => handleAddToCart(item)}
                          aria-label={`Tambah ${item.name} ke keranjang`}
                          className="absolute right-2.5 bottom-2.5 flex h-9 w-9 cursor-pointer items-center justify-center rounded-xl bg-white text-lg font-medium text-[#4A2B16] shadow-sm transition hover:scale-105 hover:bg-[#F7F5F0] active:scale-95"
                        >
                          +
                        </button>
                      )}
                    </div>

                    <div className="px-1.5 pt-3 pb-1">
                      <h3 className="text-sm font-bold text-[#1E1E1E]">
                        {item.name}
                      </h3>
                      <div className="mt-1 flex items-center justify-between gap-2">
                        <span className="text-xs text-neutral-400">
                          {item.category}
                        </span>
                        {isOutOfStock ? (
                          <span className="text-xs font-bold tracking-wide text-[#DC2626]">
                            HABIS
                          </span>
                        ) : (
                          <span className="text-xs font-bold text-[#4A2B16]">
                            {formatRupiah(item.price)}
                          </span>
                        )}
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </section>

        {/* Kanan: Keranjang Pesanan */}
        <aside
          aria-label="Keranjang Pesanan"
          className="flex flex-col justify-between border-t border-neutral-200/80 bg-white px-5 py-6 sm:px-7 lg:col-span-5 lg:border-t-0 lg:border-l xl:col-span-4"
        >
          <div>
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-[11px] font-bold tracking-[0.14em] text-[#8B6F56] uppercase">
                  Pesanan Aktif
                </p>
                <h2 className="mt-0.5 text-xl font-bold text-[#1E1E1E]">
                  Keranjang Pesanan
                </h2>
              </div>
              <span className="rounded-lg bg-[#E6F4F1] px-3 py-1 text-xs font-semibold text-[#1D706B]">
                {totalItemsInCart} Item
              </span>
            </div>

            <div className="mt-4 flex items-center justify-between rounded-xl border border-neutral-200/70 bg-[#FAF9F6] px-4 py-2.5 text-xs">
              <span className="text-neutral-500">No. Pesanan</span>
              <span className="font-mono font-bold text-[#1E1E1E]">
                {orderNumber}
              </span>
            </div>

            {/* Daftar Item di Keranjang */}
            <div className="mt-4 divide-y divide-neutral-100">
              {cart.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-neutral-200 bg-[#FAF9F6] px-4 py-8 text-center text-xs text-neutral-400">
                  Belum ada item di keranjang. Klik tombol <strong>+</strong>{" "}
                  pada menu untuk menambahkan pesanan.
                </div>
              ) : (
                cart.map((item) => {
                  const menuRef = menus.find((m) => m.id === item.menuId);
                  const canAddMore = menuRef
                    ? getRemainingStock(menuRef) > 0
                    : false;

                  return (
                    <div key={item.menuId} className="py-3.5">
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex items-center gap-3">
                          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#F4EFE6] text-[#4A2B16]">
                            <CoffeeCupIcon className="h-4 w-4" />
                          </div>
                          <div>
                            <p className="text-sm font-bold text-[#1E1E1E]">
                              {item.name}
                            </p>
                            <p className="text-xs text-neutral-400">
                              {formatRupiah(item.unitPrice)} / item
                            </p>
                          </div>
                        </div>

                        <p className="text-sm font-bold text-[#1E1E1E]">
                          {formatRupiah(item.unitPrice * item.quantity)}
                        </p>
                      </div>

                      <div className="mt-3 flex items-center justify-between">
                        <div className="inline-flex items-center rounded-lg border border-neutral-200 bg-[#FAF9F6]">
                          <button
                            type="button"
                            onClick={() => handleUpdateQty(item.menuId, -1)}
                            aria-label={`Kurangi jumlah ${item.name}`}
                            className="flex h-7 w-7 cursor-pointer items-center justify-center text-sm font-semibold text-neutral-600 transition hover:text-[#4A2B16]"
                          >
                            −
                          </button>
                          <span className="min-w-8 text-center text-xs font-bold text-[#1E1E1E]">
                            {item.quantity}
                          </span>
                          <button
                            type="button"
                            onClick={() => handleUpdateQty(item.menuId, 1)}
                            disabled={!canAddMore}
                            aria-label={`Tambah jumlah ${item.name}`}
                            className="flex h-7 w-7 cursor-pointer items-center justify-center text-sm font-semibold text-neutral-600 transition hover:text-[#4A2B16] disabled:cursor-not-allowed disabled:opacity-35"
                          >
                            +
                          </button>
                        </div>

                        <button
                          type="button"
                          onClick={() => handleRemoveItem(item.menuId)}
                          className="inline-flex cursor-pointer items-center gap-1 text-xs font-medium text-[#DC2626] transition hover:text-red-700"
                        >
                          <TrashIcon />
                          <span>Hapus</span>
                        </button>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>

          {/* Ringkasan & Pembayaran */}
          <div className="mt-5 border-t border-neutral-200/80 pt-4">
            <div className="space-y-2 text-xs">
              <div className="flex items-center justify-between text-neutral-500">
                <span>Subtotal</span>
                <span className="font-semibold text-[#1E1E1E]">
                  {formatRupiah(subtotal)}
                </span>
              </div>
              <div className="flex items-center justify-between text-neutral-500">
                <span>Pajak PB1 (10%)</span>
                <span className="font-semibold text-[#1E1E1E]">
                  {formatRupiah(tax)}
                </span>
              </div>
            </div>

            <div className="mt-3 flex items-center justify-between border-t border-neutral-100 pt-3">
              <span className="text-sm font-bold tracking-wide text-[#1E1E1E]">
                TOTAL
              </span>
              <span className="text-2xl font-extrabold text-[#4A2B16]">
                {formatRupiah(total)}
              </span>
            </div>

            <div className="mt-5">
              <p className="mb-2 text-xs font-semibold text-neutral-600">
                Metode Pembayaran
              </p>
              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={() => {
                    setPaymentMethod("tunai");
                    setStatusMessage(null);
                  }}
                  className={`flex cursor-pointer items-center justify-center gap-2 rounded-xl px-3 py-2.5 text-xs font-semibold transition ${
                    paymentMethod === "tunai"
                      ? "border-2 border-[#1D706B] bg-[#EEF8F6] text-[#1D706B]"
                      : "border border-transparent bg-[#F2EFEA] text-neutral-600 hover:bg-[#EAE5DD]"
                  }`}
                >
                  <CashIcon />
                  <span>Tunai</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setPaymentMethod("qris");
                    setStatusMessage(null);
                  }}
                  className={`flex cursor-pointer items-center justify-center gap-2 rounded-xl px-3 py-2.5 text-xs font-semibold transition ${
                    paymentMethod === "qris"
                      ? "border-2 border-[#1D706B] bg-[#EEF8F6] text-[#1D706B]"
                      : "border border-transparent bg-[#F2EFEA] text-neutral-600 hover:bg-[#EAE5DD]"
                  }`}
                >
                  <QrIcon />
                  <span>QRIS</span>
                </button>
              </div>
            </div>

            {paymentMethod === "tunai" ? (
              <div className="mt-4 grid grid-cols-2 gap-2.5">
                <div>
                  <label
                    htmlFor="cash-received"
                    className="mb-1 block text-[11px] font-medium text-neutral-500"
                  >
                    Uang Diterima
                  </label>
                  <div className="flex items-center rounded-xl border border-neutral-200 bg-white px-3 py-2.5 focus-within:border-[#4A2B16] focus-within:ring-2 focus-within:ring-[#4A2B16]/15">
                    <span className="mr-1.5 text-xs font-semibold text-neutral-400">
                      Rp
                    </span>
                    <input
                      id="cash-received"
                      type="text"
                      inputMode="numeric"
                      value={numericCash > 0 ? formatNumberId(numericCash) : ""}
                      onChange={(e) => {
                        setCashInput(e.target.value.replace(/\D/g, ""));
                        setStatusMessage(null);
                      }}
                      placeholder="0"
                      className="w-full bg-transparent text-xs font-bold text-[#1E1E1E] focus:outline-none"
                    />
                  </div>
                </div>

                <div>
                  <p className="mb-1 text-[11px] font-medium text-neutral-500">
                    Kembalian
                  </p>
                  <div
                    className={`flex items-center rounded-xl border px-3 py-2.5 ${
                      change < 0 && total > 0
                        ? "border-red-200 bg-red-50/70 text-red-600"
                        : "border-[#B8DCD6] bg-[#EEF8F6] text-[#1D706B]"
                    }`}
                  >
                    <span className="mr-1.5 text-xs font-semibold opacity-70">
                      Rp
                    </span>
                    <span className="text-xs font-bold">
                      {total === 0
                        ? "0"
                        : change < 0
                        ? `Kurang ${formatNumberId(Math.abs(change))}`
                        : formatNumberId(change)}
                    </span>
                  </div>
                </div>
              </div>
            ) : (
              <div className="mt-4 rounded-xl border border-[#B8DCD6] bg-[#EEF8F6] px-3.5 py-2.5 text-xs text-[#1D706B]">
                Tagihan QRIS sebesar <strong>{formatRupiah(total)}</strong> siap
                dipindai pelanggan.
              </div>
            )}

            {statusMessage && (
              <div
                role={statusMessage.type === "error" ? "alert" : "status"}
                className={`mt-3 rounded-xl border px-3.5 py-2.5 text-xs font-medium ${
                  statusMessage.type === "error"
                    ? "border-red-200 bg-red-50 text-red-700"
                    : "border-emerald-200 bg-emerald-50 text-emerald-800"
                }`}
              >
                {statusMessage.text}
              </div>
            )}

            <div className="mt-4 flex gap-2.5">
              <button
                type="button"
                disabled={isCheckingOut}
                onClick={handlePayOrder}
                className="flex flex-1 cursor-pointer items-center justify-center gap-2 rounded-xl bg-[#0F766E] px-4 py-3.5 text-xs font-bold tracking-wide text-white shadow-sm transition hover:bg-[#0D645D] active:scale-[0.99] disabled:opacity-60"
              >
                <ReceiptIcon />
                <span>
                  {isCheckingOut ? "MEMPROSES..." : "BAYAR & LUNAS"}
                </span>
              </button>

              <button
                type="button"
                onClick={handleOpenReceipt}
                className="cursor-pointer rounded-xl bg-[#162235] px-4 py-3.5 text-xs font-bold tracking-wide text-white transition hover:bg-[#223450] active:scale-[0.99]"
              >
                CETAK STRUK
              </button>
            </div>
          </div>
        </aside>
      </main>

      {/* Modal Preview Struk */}
      {showReceiptModal && lastReceipt && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Struk Pembayaran"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4 backdrop-blur-xs"
        >
          <div className="w-full max-w-sm rounded-2xl bg-white p-6 shadow-2xl">
            <div className="border-b border-dashed border-neutral-300 pb-4 text-center">
              <p className="text-xs font-bold tracking-widest text-[#4A2B16] uppercase">
                POS Coffee Shop
              </p>
              <p className="mt-1 font-mono text-xs text-neutral-500">
                {lastReceipt.orderNumber} · {lastReceipt.paidAt}
              </p>
              <p className="mt-0.5 text-xs text-neutral-500">
                Kasir: {lastReceipt.cashierName}
              </p>
            </div>

            <div className="my-4 space-y-2 border-b border-dashed border-neutral-300 pb-4 text-xs">
              {lastReceipt.items.map((item) => (
                <div
                  key={item.menuId}
                  className="flex items-center justify-between gap-2"
                >
                  <span>
                    {item.name} × {item.quantity}
                  </span>
                  <span className="font-semibold">
                    {formatRupiah(item.unitPrice * item.quantity)}
                  </span>
                </div>
              ))}
            </div>

            <div className="space-y-1.5 text-xs">
              <div className="flex justify-between text-neutral-500">
                <span>Subtotal</span>
                <span>{formatRupiah(lastReceipt.subtotal)}</span>
              </div>
              <div className="flex justify-between text-neutral-500">
                <span>Pajak PB1 (10%)</span>
                <span>{formatRupiah(lastReceipt.tax)}</span>
              </div>
              <div className="flex justify-between pt-1 text-sm font-bold text-[#1E1E1E]">
                <span>Total</span>
                <span>{formatRupiah(lastReceipt.total)}</span>
              </div>
              <div className="flex justify-between pt-1 text-neutral-500">
                <span>Bayar ({lastReceipt.paymentMethod.toUpperCase()})</span>
                <span>{formatRupiah(lastReceipt.cashReceived)}</span>
              </div>
              <div className="flex justify-between font-semibold text-[#1D706B]">
                <span>Kembalian</span>
                <span>{formatRupiah(lastReceipt.change)}</span>
              </div>
            </div>

            <div className="mt-6 flex gap-2.5">
              <button
                type="button"
                onClick={() => window.print()}
                className="flex-1 cursor-pointer rounded-xl bg-[#4A2B16] py-2.5 text-xs font-bold text-white transition hover:bg-[#3A2110]"
              >
                Print Struk
              </button>
              <button
                type="button"
                onClick={() => setShowReceiptModal(false)}
                className="flex-1 cursor-pointer rounded-xl border border-neutral-200 py-2.5 text-xs font-semibold text-neutral-700 transition hover:bg-neutral-50"
              >
                Tutup
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
