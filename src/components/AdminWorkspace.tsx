"use client";

import { useRouter } from "next/navigation";
import { FormEvent, useCallback, useEffect, useMemo, useState } from "react";
import { formatNumberId, formatRupiah } from "@/lib/menu-data";
import {
  getIngredientStatus,
  type AdminIngredientRecord,
  type AdminInventoryRecord,
  type AdminItemKind,
  type InventorySnapshot,
  type MenuRecipeIngredient,
  type MenuStatus,
} from "@/types/admin";
import type { SessionPayload, UserRole } from "@/types/auth";
import type { MenuCategory } from "@/types/pos";

type TabFilter = "all" | "menu" | "bahan";

const PAGE_SIZE = 4;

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

function CubeIcon({ className = "h-4 w-4" }: { className?: string }) {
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
      <path d="M21 8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16Z" />
      <path d="m3.3 7 8.7 5 8.7-5" />
      <path d="M12 22V12" />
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

function notifyInventorySync() {
  if (typeof BroadcastChannel !== "undefined") {
    const channel = new BroadcastChannel("kaferid-inventory");
    channel.postMessage({ type: "updated" });
    channel.close();
  }
}

export default function AdminWorkspace({
  session,
  initialSnapshot,
}: {
  session: SessionPayload;
  initialSnapshot: InventorySnapshot;
}) {
  const router = useRouter();
  const [records, setRecords] = useState<AdminInventoryRecord[]>(
    initialSnapshot.records
  );
  const [lastUpdated, setLastUpdated] = useState(initialSnapshot.lastUpdated);
  const [activeTab, setActiveTab] = useState<TabFilter>("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [currentPage, setCurrentPage] = useState(1);
  const [isLoggingOut, setIsLoggingOut] = useState(false);
  const [isSaving, setIsSaving] = useState(false);

  // Modal Tambah / Edit
  const [formModalOpen, setFormModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [formKind, setFormKind] = useState<AdminItemKind>("menu");
  const [formName, setFormName] = useState("");
  const [formMenuCategory, setFormMenuCategory] =
    useState<MenuCategory>("Espresso Based");
  const [formPrice, setFormPrice] = useState("25000");
  const [formMenuStock, setFormMenuStock] = useState("15");
  const [formMenuStatus, setFormMenuStatus] = useState<MenuStatus>("Tersedia");
  const [formRecipe, setFormRecipe] = useState<MenuRecipeIngredient[]>([]);
  const [formStock, setFormStock] = useState("1000");
  const [formMinStock, setFormMinStock] = useState("500");
  const [formUnit, setFormUnit] = useState<"gram" | "ml" | "pcs">("gram");
  const [formError, setFormError] = useState<string | null>(null);

  // Modal + Stok
  const [restockTarget, setRestockTarget] =
    useState<AdminIngredientRecord | null>(null);
  const [restockAmount, setRestockAmount] = useState("1000");

  // Modal Konfirmasi Hapus
  const [deleteTarget, setDeleteTarget] = useState<AdminInventoryRecord | null>(
    null
  );

  const fetchLatestSnapshot = useCallback(async () => {
    try {
      const response = await fetch("/api/inventory", { cache: "no-store" });
      if (!response.ok) return;
      const snapshot = (await response.json()) as InventorySnapshot;
      setRecords(snapshot.records);
      setLastUpdated(snapshot.lastUpdated);
    } catch {
      // Abaikan sementara jika offline/jaringan terputus
    }
  }, []);

  useEffect(() => {
    const intervalId = window.setInterval(fetchLatestSnapshot, 4000);
    const handleFocus = () => {
      void fetchLatestSnapshot();
    };
    window.addEventListener("focus", handleFocus);

    let channel: BroadcastChannel | null = null;
    if (typeof BroadcastChannel !== "undefined") {
      channel = new BroadcastChannel("kaferid-inventory");
      channel.onmessage = () => {
        void fetchLatestSnapshot();
      };
    }

    return () => {
      window.clearInterval(intervalId);
      window.removeEventListener("focus", handleFocus);
      channel?.close();
    };
  }, [fetchLatestSnapshot]);

  const filteredRecords = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    return records.filter((item) => {
      const matchesTab = activeTab === "all" || item.kind === activeTab;
      const matchesQuery =
        !query ||
        item.id.toLowerCase().includes(query) ||
        item.name.toLowerCase().includes(query) ||
        item.category.toLowerCase().includes(query);
      return matchesTab && matchesQuery;
    });
  }, [records, activeTab, searchQuery]);

  const totalPages = Math.max(1, Math.ceil(filteredRecords.length / PAGE_SIZE));
  const safePage = Math.min(currentPage, totalPages);
  const paginatedRecords = useMemo(() => {
    const start = (safePage - 1) * PAGE_SIZE;
    return filteredRecords.slice(start, start + PAGE_SIZE);
  }, [filteredRecords, safePage]);

  const ingredientOptions = useMemo(
    () =>
      records.filter(
        (item): item is AdminIngredientRecord => item.kind === "bahan"
      ),
    [records]
  );

  const openAddModal = () => {
    setEditingId(null);
    setFormKind(activeTab === "bahan" ? "bahan" : "menu");
    setFormName("");
    setFormMenuCategory("Espresso Based");
    setFormPrice("24000");
    setFormMenuStock("15");
    setFormMenuStatus("Tersedia");
    setFormRecipe([]);
    setFormStock("1000");
    setFormMinStock("500");
    setFormUnit("gram");
    setFormError(null);
    setFormModalOpen(true);
  };

  const openEditModal = (item: AdminInventoryRecord) => {
    setEditingId(item.id);
    setFormKind(item.kind);
    setFormName(item.name);
    setFormError(null);

    if (item.kind === "menu") {
      setFormMenuCategory(item.category);
      setFormPrice(String(item.price));
      setFormMenuStock(String(item.stock));
      setFormMenuStatus(item.status);
      setFormRecipe(item.recipe ? item.recipe.map((r) => ({ ...r })) : []);
    } else {
      setFormStock(String(item.stock));
      setFormMinStock(String(item.minStock));
      setFormUnit(item.unit);
    }

    setFormModalOpen(true);
  };

  const handleAddRecipeRow = () => {
    const usedIds = new Set(formRecipe.map((r) => r.ingredientId));
    const nextIngredient =
      ingredientOptions.find((ing) => !usedIds.has(ing.id)) ??
      ingredientOptions[0];
    if (!nextIngredient) return;

    setFormRecipe((prev) => [
      ...prev,
      { ingredientId: nextIngredient.id, quantity: 1 },
    ]);
  };

  const handleSaveRecord = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setFormError(null);

    const trimmedName = formName.trim();
    if (!trimmedName) {
      setFormError("Nama menu atau bahan wajib diisi.");
      return;
    }

    const payload =
      formKind === "menu"
        ? {
            kind: "menu",
            name: trimmedName,
            category: formMenuCategory,
            price: Number(formPrice.replace(/\D/g, "")) || 0,
            stock: Number(formMenuStock.replace(/\D/g, "")) || 0,
            status: formMenuStatus,
            recipe: formRecipe.filter((line) => line.quantity > 0),
          }
        : {
            kind: "bahan",
            name: trimmedName,
            stock: Number(formStock.replace(/\D/g, "")) || 0,
            minStock: Number(formMinStock.replace(/\D/g, "")) || 0,
            unit: formUnit,
          };

    if (formKind === "menu" && (payload.price as number) <= 0) {
      setFormError("Harga menu harus lebih dari 0.");
      return;
    }

    setIsSaving(true);
    try {
      const response = await fetch(
        editingId ? `/api/inventory/${editingId}` : "/api/inventory",
        {
          method: editingId ? "PATCH" : "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        }
      );

      const data = (await response.json()) as {
        error?: string;
        snapshot?: InventorySnapshot;
      };

      if (!response.ok || !data.snapshot) {
        setFormError(data.error ?? "Gagal menyimpan data.");
        return;
      }

      setRecords(data.snapshot.records);
      setLastUpdated(data.snapshot.lastUpdated);
      if (!editingId) setCurrentPage(1);
      setFormModalOpen(false);
      notifyInventorySync();
    } catch {
      setFormError("Tidak dapat terhubung ke server.");
    } finally {
      setIsSaving(false);
    }
  };

  const handleConfirmRestock = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!restockTarget) return;

    const addQty = Number(restockAmount.replace(/\D/g, "")) || 0;
    if (addQty <= 0) return;

    setIsSaving(true);
    try {
      const response = await fetch(`/api/inventory/${restockTarget.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "restock", amount: addQty }),
      });

      const data = (await response.json()) as { snapshot?: InventorySnapshot };
      if (response.ok && data.snapshot) {
        setRecords(data.snapshot.records);
        setLastUpdated(data.snapshot.lastUpdated);
        notifyInventorySync();
      }
      setRestockTarget(null);
    } finally {
      setIsSaving(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;

    setIsSaving(true);
    try {
      const response = await fetch(`/api/inventory/${deleteTarget.id}`, {
        method: "DELETE",
      });
      const data = (await response.json()) as { snapshot?: InventorySnapshot };
      if (response.ok && data.snapshot) {
        setRecords(data.snapshot.records);
        setLastUpdated(data.snapshot.lastUpdated);
        notifyInventorySync();
      }
      setDeleteTarget(null);
    } finally {
      setIsSaving(false);
    }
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
    <div className="min-h-screen bg-[#F7F5F0] text-[#1E1E1E]">
      {/* Header Dark Navy Admin */}
      <header className="sticky top-0 z-20 flex flex-wrap items-center justify-between gap-3 bg-[#132030] px-5 py-3.5 text-white shadow-sm sm:px-8">
        <div className="flex items-center gap-3.5">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#F4EFE6] text-[#4A2B16]">
            <CoffeeCupIcon />
          </div>
          <div>
            <p className="text-[10px] font-semibold tracking-[0.16em] text-slate-400 uppercase">
              POS Coffee Shop
            </p>
            <h1 className="text-base font-bold tracking-tight text-white">
              Manajemen Menu &amp; Stok Bahan
            </h1>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <span className="rounded-full border border-[#1E6B5C] bg-[#133D40] px-4 py-1.5 text-xs font-medium text-[#A7F3D0]">
            Peran:{" "}
            <strong className="font-bold text-white">
              {ROLE_LABELS[session.role]}
            </strong>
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

      <main className="mx-auto max-w-6xl px-5 py-7 sm:px-8 sm:py-8">
        {/* Judul Halaman & Timestamp */}
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-[11px] font-bold tracking-[0.16em] text-[#8B6F56] uppercase">
              Pengelolaan Operasional
            </p>
            <h2 className="mt-1 text-2xl font-bold tracking-tight text-[#1E1E1E] sm:text-[26px]">
              Data menu dan inventaris
            </h2>
            <p className="mt-1 text-sm text-neutral-500">
              Perbarui katalog penjualan dan pantau ketersediaan bahan baku.
              Perubahan menu otomatis tersinkron ke halaman Kasir.
            </p>
          </div>

          <div className="rounded-xl border border-neutral-200/70 bg-[#EDE8DF] px-4 py-2 text-right">
            <p className="text-[10px] font-medium text-neutral-500">
              Terakhir diperbarui
            </p>
            <p className="text-xs font-bold text-[#1E1E1E]">{lastUpdated}</p>
          </div>
        </div>

        {/* Toolbar Tab Filter, Search & Tambah Data */}
        <section
          aria-label="Filter dan Pencarian Inventaris"
          className="mt-6 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-neutral-200/80 bg-white p-3 shadow-[0_6px_20px_-10px_rgba(45,30,18,0.06)]"
        >
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => {
                setActiveTab("all");
                setCurrentPage(1);
              }}
              className={`cursor-pointer rounded-xl px-3.5 py-2.5 text-xs font-semibold transition ${
                activeTab === "all"
                  ? "bg-[#4A2B16] text-white shadow-xs"
                  : "text-neutral-600 hover:bg-neutral-100"
              }`}
            >
              Semua ({records.length})
            </button>

            <button
              type="button"
              onClick={() => {
                setActiveTab("menu");
                setCurrentPage(1);
              }}
              className={`inline-flex cursor-pointer items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-semibold transition ${
                activeTab === "menu"
                  ? "bg-[#0F766E] text-white shadow-xs"
                  : "text-neutral-600 hover:bg-neutral-100"
              }`}
            >
              <CoffeeCupIcon className="h-4 w-4" />
              <span>Master Menu</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setActiveTab("bahan");
                setCurrentPage(1);
              }}
              className={`inline-flex cursor-pointer items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-semibold transition ${
                activeTab === "bahan"
                  ? "bg-[#0F766E] text-white shadow-xs"
                  : "text-neutral-600 hover:bg-neutral-100"
              }`}
            >
              <CubeIcon className="h-4 w-4" />
              <span>Stok Bahan Baku</span>
            </button>
          </div>

          <div className="flex flex-1 flex-wrap items-center justify-end gap-2.5 sm:flex-initial">
            <div className="relative min-w-[200px] flex-1 sm:w-56 sm:flex-initial">
              <span className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3.5">
                <SearchIcon />
              </span>
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  setCurrentPage(1);
                }}
                placeholder="Cari data..."
                className="w-full rounded-xl border border-neutral-200 bg-[#FAF9F6] py-2.5 pr-3.5 pl-9 text-xs text-neutral-800 placeholder:text-neutral-400 transition focus:border-[#0F766E] focus:bg-white focus:ring-2 focus:ring-[#0F766E]/15 focus:outline-none"
              />
            </div>

            <button
              type="button"
              onClick={openAddModal}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-[#1D63B8] px-4 py-2.5 text-xs font-semibold text-white shadow-xs transition hover:bg-[#17529A] active:scale-[0.99]"
            >
              <span className="text-sm leading-none">+</span>
              <span>Tambah Data</span>
            </button>
          </div>
        </section>

        {/* Tabel Data Menu & Inventaris */}
        <section
          aria-label="Tabel Data Menu dan Inventaris"
          className="mt-5 overflow-hidden rounded-2xl border border-neutral-200/80 bg-white shadow-[0_12px_32px_-16px_rgba(45,30,18,0.1)]"
        >
          <div className="overflow-x-auto">
            <table className="w-full min-w-[720px] text-left">
              <thead>
                <tr className="border-b border-neutral-200/70 bg-[#EFECE6] text-[11px] font-bold tracking-[0.08em] text-[#6B5B4E] uppercase">
                  <th className="px-6 py-4">ID</th>
                  <th className="px-4 py-4">Nama Menu / Bahan</th>
                  <th className="px-4 py-4">Kategori</th>
                  <th className="px-4 py-4">Harga / Stok</th>
                  <th className="px-4 py-4">Status</th>
                  <th className="px-6 py-4 text-right">Aksi</th>
                </tr>
              </thead>

              <tbody className="divide-y divide-neutral-100 text-sm">
                {paginatedRecords.length === 0 ? (
                  <tr>
                    <td
                      colSpan={6}
                      className="px-6 py-12 text-center text-sm text-neutral-400"
                    >
                      Tidak ada data yang cocok dengan pencarian Anda.
                    </td>
                  </tr>
                ) : (
                  paginatedRecords.map((item) => {
                    const isMenu = item.kind === "menu";
                    const ingredientStatus =
                      item.kind === "bahan" ? getIngredientStatus(item) : null;

                    return (
                      <tr
                        key={item.id}
                        className="transition hover:bg-[#FAF9F6]/70"
                      >
                        <td className="px-6 py-4">
                          <span className="inline-block rounded-lg bg-[#F3EFE8] px-2.5 py-1 font-mono text-xs font-semibold text-[#6A5A4E]">
                            {item.id}
                          </span>
                        </td>

                        <td className="px-4 py-4">
                          <div className="flex items-center gap-3">
                            <span
                              className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${
                                isMenu
                                  ? "bg-[#F4EFE6] text-[#6B4423]"
                                  : "bg-[#E7F4F1] text-[#1D706B]"
                              }`}
                            >
                              {isMenu ? (
                                <CoffeeCupIcon className="h-4 w-4" />
                              ) : (
                                <CubeIcon className="h-4 w-4" />
                              )}
                            </span>
                            <div>
                              <span className="font-semibold text-[#1E1E1E]">
                                {item.name}
                              </span>
                              {item.kind === "menu" && (
                                <p className="text-[11px] text-neutral-400">
                                  Stok kasir: {item.stock} porsi ·{" "}
                                  {item.recipe && item.recipe.length > 0
                                    ? `${item.recipe.length} bahan resep`
                                    : "Tanpa resep bahan"}
                                </p>
                              )}
                            </div>
                          </div>
                        </td>

                        <td className="px-4 py-4 text-xs text-neutral-500">
                          {item.category}
                        </td>

                        <td className="px-4 py-4 text-xs font-semibold text-[#1E1E1E]">
                          {isMenu
                            ? formatRupiah(item.price)
                            : `${formatNumberId(item.stock)} ${item.unit}`}
                        </td>

                        <td className="px-4 py-4">
                          {isMenu ? (
                            <span
                              className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold ${
                                item.status === "Tersedia"
                                  ? "bg-emerald-50 text-emerald-700"
                                  : "bg-red-50 text-red-600"
                              }`}
                            >
                              <span
                                className={`h-1.5 w-1.5 rounded-full ${
                                  item.status === "Tersedia"
                                    ? "bg-emerald-500"
                                    : "bg-red-500"
                                }`}
                              />
                              {item.status}
                            </span>
                          ) : (
                            <span
                              className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold ${
                                ingredientStatus === "Aman"
                                  ? "bg-emerald-50 text-emerald-700"
                                  : ingredientStatus === "Menipis"
                                  ? "bg-amber-50 text-amber-700"
                                  : "bg-red-50 text-red-600"
                              }`}
                            >
                              <span
                                className={`h-1.5 w-1.5 rounded-full ${
                                  ingredientStatus === "Aman"
                                    ? "bg-emerald-500"
                                    : ingredientStatus === "Menipis"
                                    ? "bg-amber-500"
                                    : "bg-red-500"
                                }`}
                              />
                              {ingredientStatus}
                            </span>
                          )}
                        </td>

                        <td className="px-6 py-4">
                          <div className="flex items-center justify-end gap-2">
                            {item.kind === "bahan" && (
                              <button
                                type="button"
                                onClick={() => {
                                  setRestockTarget(item);
                                  setRestockAmount("1000");
                                }}
                                className="cursor-pointer rounded-lg border border-[#B8DCD6] bg-white px-3 py-1.5 text-xs font-semibold text-[#0F766E] transition hover:bg-[#EEF8F6]"
                              >
                                + Stok
                              </button>
                            )}

                            <button
                              type="button"
                              onClick={() => openEditModal(item)}
                              className="cursor-pointer rounded-lg border border-neutral-200 bg-white px-3 py-1.5 text-xs font-semibold text-neutral-700 transition hover:bg-neutral-50"
                            >
                              Edit
                            </button>

                            <button
                              type="button"
                              onClick={() => setDeleteTarget(item)}
                              className="cursor-pointer rounded-lg border border-red-200 bg-white px-3 py-1.5 text-xs font-semibold text-red-600 transition hover:bg-red-50"
                            >
                              Hapus
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>

          {/* Footer Pagination */}
          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-neutral-100 px-6 py-4 text-xs text-neutral-400">
            <span>
              Menampilkan {paginatedRecords.length} dari {filteredRecords.length}{" "}
              data
            </span>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                disabled={safePage <= 1}
                onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                aria-label="Halaman sebelumnya"
                className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg border border-neutral-200 bg-white text-neutral-500 transition hover:bg-neutral-50 disabled:cursor-not-allowed disabled:opacity-40"
              >
                &lt;
              </button>

              {Array.from({ length: totalPages }, (_, index) => index + 1).map(
                (pageNum) => (
                  <button
                    key={pageNum}
                    type="button"
                    onClick={() => setCurrentPage(pageNum)}
                    className={`flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg text-xs font-semibold transition ${
                      pageNum === safePage
                        ? "bg-[#4A2B16] text-white"
                        : "border border-neutral-200 bg-white text-neutral-600 hover:bg-neutral-50"
                    }`}
                  >
                    {pageNum}
                  </button>
                )
              )}

              <button
                type="button"
                disabled={safePage >= totalPages}
                onClick={() =>
                  setCurrentPage((p) => Math.min(totalPages, p + 1))
                }
                aria-label="Halaman berikutnya"
                className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg border border-neutral-200 bg-white text-neutral-500 transition hover:bg-neutral-50 disabled:cursor-not-allowed disabled:opacity-40"
              >
                &gt;
              </button>
            </div>
          </div>
        </section>
      </main>

      {/* Modal Tambah / Edit Data */}
      {formModalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={editingId ? "Edit Data" : "Tambah Data"}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4 backdrop-blur-xs"
        >
          <form
            onSubmit={handleSaveRecord}
            className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-[#1E1E1E]">
                {editingId ? `Edit Data (${editingId})` : "Tambah Data Baru"}
              </h3>
              <button
                type="button"
                onClick={() => setFormModalOpen(false)}
                className="cursor-pointer text-sm text-neutral-400 hover:text-neutral-700"
                aria-label="Tutup modal"
              >
                ✕
              </button>
            </div>

            {!editingId && (
              <div className="mt-4 grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setFormKind("menu")}
                  className={`cursor-pointer rounded-xl py-2 text-xs font-semibold transition ${
                    formKind === "menu"
                      ? "bg-[#0F766E] text-white"
                      : "bg-neutral-100 text-neutral-600"
                  }`}
                >
                  Menu Penjualan
                </button>
                <button
                  type="button"
                  onClick={() => setFormKind("bahan")}
                  className={`cursor-pointer rounded-xl py-2 text-xs font-semibold transition ${
                    formKind === "bahan"
                      ? "bg-[#0F766E] text-white"
                      : "bg-neutral-100 text-neutral-600"
                  }`}
                >
                  Stok Bahan Baku
                </button>
              </div>
            )}

            <div className="mt-4 space-y-3.5 text-xs">
              <div>
                <label className="mb-1 block font-semibold text-neutral-700">
                  {formKind === "menu" ? "Nama Menu" : "Nama Bahan Baku"}
                </label>
                <input
                  type="text"
                  value={formName}
                  onChange={(e) => setFormName(e.target.value)}
                  placeholder={
                    formKind === "menu"
                      ? "Contoh: Caramel Macchiato"
                      : "Contoh: Biji Kopi Robusta"
                  }
                  className="w-full rounded-xl border border-neutral-200 px-3.5 py-2.5 text-sm focus:border-[#0F766E] focus:outline-none"
                />
              </div>

              {formKind === "menu" ? (
                <>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="mb-1 block font-semibold text-neutral-700">
                        Kategori
                      </label>
                      <select
                        value={formMenuCategory}
                        onChange={(e) =>
                          setFormMenuCategory(e.target.value as MenuCategory)
                        }
                        className="w-full rounded-xl border border-neutral-200 bg-white px-3 py-2.5 text-sm focus:border-[#0F766E] focus:outline-none"
                      >
                        <option value="Espresso Based">Espresso Based</option>
                        <option value="Non-Coffee">Non-Coffee</option>
                        <option value="Pastry">Pastry</option>
                      </select>
                    </div>
                    <div>
                      <label className="mb-1 block font-semibold text-neutral-700">
                        Status
                      </label>
                      <select
                        value={formMenuStatus}
                        onChange={(e) => {
                          const nextStatus = e.target.value as MenuStatus;
                          setFormMenuStatus(nextStatus);
                          if (nextStatus === "Habis") {
                            setFormMenuStock("0");
                          } else if ((Number(formMenuStock) || 0) <= 0) {
                            setFormMenuStock("15");
                          }
                        }}
                        className="w-full rounded-xl border border-neutral-200 bg-white px-3 py-2.5 text-sm focus:border-[#0F766E] focus:outline-none"
                      >
                        <option value="Tersedia">Tersedia</option>
                        <option value="Habis">Habis</option>
                      </select>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="mb-1 block font-semibold text-neutral-700">
                        Harga (Rp)
                      </label>
                      <input
                        type="text"
                        inputMode="numeric"
                        value={formPrice}
                        onChange={(e) =>
                          setFormPrice(e.target.value.replace(/\D/g, ""))
                        }
                        className="w-full rounded-xl border border-neutral-200 px-3.5 py-2.5 text-sm focus:border-[#0F766E] focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block font-semibold text-neutral-700">
                        Stok Menu (Porsi)
                      </label>
                      <input
                        type="text"
                        inputMode="numeric"
                        value={formMenuStock}
                        onChange={(e) => {
                          const raw = e.target.value.replace(/\D/g, "");
                          setFormMenuStock(raw);
                          setFormMenuStatus(
                            (Number(raw) || 0) <= 0 ? "Habis" : "Tersedia"
                          );
                        }}
                        className="w-full rounded-xl border border-neutral-200 px-3.5 py-2.5 text-sm focus:border-[#0F766E] focus:outline-none"
                      />
                    </div>
                  </div>

                  {/* Resep Bahan Baku Otomatis */}
                  <div className="rounded-xl border border-neutral-200 bg-[#FAF9F6] p-3">
                    <div className="flex items-center justify-between gap-2">
                      <div>
                        <p className="font-semibold text-neutral-700">
                          Resep Bahan Baku Otomatis
                        </p>
                        <p className="text-[11px] text-neutral-400">
                          Stok bahan otomatis berkurang saat menu terjual di
                          Kasir.
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={handleAddRecipeRow}
                        disabled={ingredientOptions.length === 0}
                        className="cursor-pointer rounded-lg border border-[#B8DCD6] bg-white px-2.5 py-1 text-[11px] font-semibold text-[#0F766E] transition hover:bg-[#EEF8F6] disabled:opacity-40"
                      >
                        + Bahan
                      </button>
                    </div>

                    {formRecipe.length === 0 ? (
                      <p className="mt-2 text-[11px] text-neutral-400">
                        Belum ada bahan resep untuk menu ini.
                      </p>
                    ) : (
                      <div className="mt-2.5 max-h-36 space-y-2 overflow-y-auto pr-1">
                        {formRecipe.map((line, index) => {
                          const selectedIng = ingredientOptions.find(
                            (ing) => ing.id === line.ingredientId
                          );
                          return (
                            <div
                              key={`${line.ingredientId}-${index}`}
                              className="flex items-center gap-2"
                            >
                              <select
                                value={line.ingredientId}
                                onChange={(e) =>
                                  setFormRecipe((prev) =>
                                    prev.map((row, idx) =>
                                      idx === index
                                        ? {
                                            ...row,
                                            ingredientId: e.target.value,
                                          }
                                        : row
                                    )
                                  )
                                }
                                className="min-w-0 flex-1 rounded-lg border border-neutral-200 bg-white px-2.5 py-1.5 text-xs focus:border-[#0F766E] focus:outline-none"
                              >
                                {ingredientOptions.map((ing) => (
                                  <option key={ing.id} value={ing.id}>
                                    {ing.name} ({ing.unit})
                                  </option>
                                ))}
                              </select>

                              <input
                                type="text"
                                inputMode="numeric"
                                value={String(line.quantity || "")}
                                onChange={(e) => {
                                  const qty =
                                    Number(e.target.value.replace(/\D/g, "")) ||
                                    0;
                                  setFormRecipe((prev) =>
                                    prev.map((row, idx) =>
                                      idx === index
                                        ? { ...row, quantity: qty }
                                        : row
                                    )
                                  );
                                }}
                                aria-label="Takaran bahan per porsi"
                                className="w-16 rounded-lg border border-neutral-200 bg-white px-2 py-1.5 text-center text-xs focus:border-[#0F766E] focus:outline-none"
                              />

                              <span className="w-9 text-[11px] text-neutral-500">
                                {selectedIng?.unit ?? ""}
                              </span>

                              <button
                                type="button"
                                onClick={() =>
                                  setFormRecipe((prev) =>
                                    prev.filter((_, idx) => idx !== index)
                                  )
                                }
                                aria-label="Hapus baris bahan"
                                className="cursor-pointer rounded-lg px-1.5 py-1 text-xs font-semibold text-red-500 hover:bg-red-50"
                              >
                                ✕
                              </button>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                </>
              ) : (
                <div className="grid grid-cols-3 gap-2.5">
                  <div>
                    <label className="mb-1 block font-semibold text-neutral-700">
                      Stok Saat Ini
                    </label>
                    <input
                      type="text"
                      inputMode="numeric"
                      value={formStock}
                      onChange={(e) =>
                        setFormStock(e.target.value.replace(/\D/g, ""))
                      }
                      className="w-full rounded-xl border border-neutral-200 px-3 py-2.5 text-sm focus:border-[#0F766E] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block font-semibold text-neutral-700">
                      Batas Min.
                    </label>
                    <input
                      type="text"
                      inputMode="numeric"
                      value={formMinStock}
                      onChange={(e) =>
                        setFormMinStock(e.target.value.replace(/\D/g, ""))
                      }
                      className="w-full rounded-xl border border-neutral-200 px-3 py-2.5 text-sm focus:border-[#0F766E] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block font-semibold text-neutral-700">
                      Satuan
                    </label>
                    <select
                      value={formUnit}
                      onChange={(e) =>
                        setFormUnit(e.target.value as "gram" | "ml" | "pcs")
                      }
                      className="w-full rounded-xl border border-neutral-200 bg-white px-2.5 py-2.5 text-sm focus:border-[#0F766E] focus:outline-none"
                    >
                      <option value="gram">gram</option>
                      <option value="ml">ml</option>
                      <option value="pcs">pcs</option>
                    </select>
                  </div>
                </div>
              )}

              {formError && (
                <p className="rounded-xl bg-red-50 px-3 py-2 text-xs font-medium text-red-700">
                  {formError}
                </p>
              )}
            </div>

            <div className="mt-6 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setFormModalOpen(false)}
                className="cursor-pointer rounded-xl border border-neutral-200 px-4 py-2 text-xs font-semibold text-neutral-600 hover:bg-neutral-50"
              >
                Batal
              </button>
              <button
                type="submit"
                disabled={isSaving}
                className="cursor-pointer rounded-xl bg-[#1D63B8] px-4 py-2 text-xs font-semibold text-white hover:bg-[#17529A] disabled:opacity-60"
              >
                {isSaving ? "Menyimpan..." : "Simpan Data"}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Modal Tambah Stok Bahan */}
      {restockTarget && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Tambah Stok Bahan"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4 backdrop-blur-xs"
        >
          <form
            onSubmit={handleConfirmRestock}
            className="w-full max-w-sm rounded-2xl bg-white p-6 shadow-2xl"
          >
            <h3 className="text-base font-bold text-[#1E1E1E]">
              Tambah Stok — {restockTarget.name}
            </h3>
            <p className="mt-1 text-xs text-neutral-500">
              Stok saat ini:{" "}
              <strong>
                {formatNumberId(restockTarget.stock)} {restockTarget.unit}
              </strong>
            </p>

            <div className="mt-4 flex gap-2">
              {["500", "1000", "2500"].map((preset) => (
                <button
                  key={preset}
                  type="button"
                  onClick={() => setRestockAmount(preset)}
                  className={`flex-1 cursor-pointer rounded-lg border py-1.5 text-xs font-semibold transition ${
                    restockAmount === preset
                      ? "border-[#0F766E] bg-[#EEF8F6] text-[#0F766E]"
                      : "border-neutral-200 text-neutral-600 hover:bg-neutral-50"
                  }`}
                >
                  +{formatNumberId(Number(preset))}
                </button>
              ))}
            </div>

            <div className="mt-3">
              <label className="mb-1 block text-xs font-semibold text-neutral-700">
                Jumlah Tambahan ({restockTarget.unit})
              </label>
              <input
                type="text"
                inputMode="numeric"
                value={restockAmount}
                onChange={(e) =>
                  setRestockAmount(e.target.value.replace(/\D/g, ""))
                }
                className="w-full rounded-xl border border-neutral-200 px-3.5 py-2.5 text-sm focus:border-[#0F766E] focus:outline-none"
              />
            </div>

            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setRestockTarget(null)}
                className="cursor-pointer rounded-xl border border-neutral-200 px-4 py-2 text-xs font-semibold text-neutral-600 hover:bg-neutral-50"
              >
                Batal
              </button>
              <button
                type="submit"
                disabled={isSaving}
                className="cursor-pointer rounded-xl bg-[#0F766E] px-4 py-2 text-xs font-semibold text-white hover:bg-[#0D645D] disabled:opacity-60"
              >
                {isSaving ? "Menyimpan..." : "Tambahkan Stok"}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Modal Konfirmasi Hapus */}
      {deleteTarget && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Konfirmasi Hapus Data"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4 backdrop-blur-xs"
        >
          <div className="w-full max-w-sm rounded-2xl bg-white p-6 shadow-2xl">
            <h3 className="text-base font-bold text-[#1E1E1E]">
              Hapus {deleteTarget.name}?
            </h3>
            <p className="mt-1.5 text-xs leading-relaxed text-neutral-500">
              Data dengan ID <strong>{deleteTarget.id}</strong> akan dihapus{" "}
              {deleteTarget.kind === "menu"
                ? "dari daftar manajemen menu dan kasir."
                : "dari daftar stok bahan baku."}
            </p>
            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setDeleteTarget(null)}
                className="cursor-pointer rounded-xl border border-neutral-200 px-4 py-2 text-xs font-semibold text-neutral-600 hover:bg-neutral-50"
              >
                Batal
              </button>
              <button
                type="button"
                disabled={isSaving}
                onClick={handleConfirmDelete}
                className="cursor-pointer rounded-xl bg-red-600 px-4 py-2 text-xs font-semibold text-white hover:bg-red-700 disabled:opacity-60"
              >
                {isSaving ? "Menghapus..." : "Ya, Hapus"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
