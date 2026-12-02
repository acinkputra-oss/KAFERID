"use client";

import { useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { formatNumberId, formatRupiah } from "@/lib/menu-data";
import type { SessionPayload, UserRole } from "@/types/auth";
import type { SalesSummary } from "@/types/sales";

type PeriodMode = "daily" | "monthly";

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

function CalendarIcon() {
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
      <rect width="18" height="18" x="3" y="4" rx="2" />
      <line x1="16" y1="2" x2="16" y2="6" />
      <line x1="8" y1="2" x2="8" y2="6" />
      <line x1="3" y1="10" x2="21" y2="10" />
    </svg>
  );
}

function DownloadIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.9}
      strokeLinecap="round"
      strokeLinejoin="round"
      className="h-4 w-4"
      aria-hidden="true"
    >
      <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
      <polyline points="7 10 12 15 17 10" />
      <line x1="12" y1="15" x2="12" y2="3" />
    </svg>
  );
}

function ReceiptCardIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.8}
      strokeLinecap="round"
      strokeLinejoin="round"
      className="h-5 w-5"
      aria-hidden="true"
    >
      <path d="M4 2v20l2-1 2 1 2-1 2 1 2-1 2 1 2-1 2 1V2l-2 1-2-1-2 1-2-1-2 1-2-1-2 1Z" />
      <path d="M8 7h8" />
      <path d="M8 11h8" />
      <path d="M8 15h4" />
    </svg>
  );
}

function TrendUpIcon({ className = "h-5 w-5" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      <polyline points="22 7 13.5 15.5 8.5 10.5 2 17" />
      <polyline points="16 7 22 7 22 13" />
    </svg>
  );
}

function StarBadgeIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.8}
      strokeLinecap="round"
      strokeLinejoin="round"
      className="h-5 w-5"
      aria-hidden="true"
    >
      <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" />
    </svg>
  );
}

function formatMillionShort(value: number): string {
  const millions = value / 1_000_000;
  const formatted = millions.toFixed(1).replace(".", ",");
  return `${formatted.endsWith(",0") ? formatted.slice(0, -2) : formatted} jt`;
}

function formatRankBadgeClass(rank: number): string {
  if (rank === 1) return "bg-[#4A2B16] text-white";
  if (rank === 2) return "bg-[#DCE3EA] text-[#334155]";
  if (rank === 3) return "bg-[#EDE2D3] text-[#785233]";
  return "bg-[#F1EFEA] text-neutral-600";
}

export default function ManagerWorkspace({
  session,
  initialSummary,
}: {
  session: SessionPayload;
  initialSummary: SalesSummary;
}) {
  const router = useRouter();
  const [summary, setSummary] = useState<SalesSummary>(initialSummary);
  const [period, setPeriod] = useState<PeriodMode>("daily");
  const [selectedDate, setSelectedDate] = useState("2026-12-01");
  const [selectedMonth, setSelectedMonth] = useState("2026-12");
  const [isLoggingOut, setIsLoggingOut] = useState(false);

  const fetchLatestSummary = useCallback(async () => {
    try {
      const response = await fetch("/api/sales", { cache: "no-store" });
      if (!response.ok) return;
      const latest = (await response.json()) as SalesSummary;
      setSummary(latest);
    } catch {
      // Abaikan sementara jika offline/jaringan terputus
    }
  }, []);

  useEffect(() => {
    const intervalId = window.setInterval(fetchLatestSummary, 5000);
    const handleFocus = () => {
      void fetchLatestSummary();
    };
    window.addEventListener("focus", handleFocus);

    let channel: BroadcastChannel | null = null;
    if (typeof BroadcastChannel !== "undefined") {
      channel = new BroadcastChannel("kaferid-inventory");
      channel.onmessage = () => {
        void fetchLatestSummary();
      };
    }

    return () => {
      window.clearInterval(intervalId);
      window.removeEventListener("focus", handleFocus);
      channel?.close();
    };
  }, [fetchLatestSummary]);

  const activeData = period === "daily" ? summary.daily : summary.monthly;
  const chartData =
    period === "daily"
      ? summary.daily.weeklyChart
      : summary.monthly.monthlyChart;

  const yMax =
    period === "daily"
      ? Math.max(
          6_000_000,
          Math.ceil(Math.max(...chartData.map((d) => d.revenue)) / 1_500_000) *
            1_500_000
        )
      : Math.max(
          150_000_000,
          Math.ceil(
            Math.max(...chartData.map((d) => d.revenue)) / 30_000_000
          ) * 30_000_000
        );

  const yTicks = [yMax, yMax * 0.75, yMax * 0.5, yMax * 0.25, 0];

  const handleDownloadReport = () => {
    const periodLabel =
      period === "daily" ? `Harian (${selectedDate})` : `Bulanan (${selectedMonth})`;

    const lines = [
      `Laporan Penjualan POS Coffee Shop - ${periodLabel}`,
      `Manajer,${session.name}`,
      `Total Transaksi,${activeData.totalTransactions}`,
      `Pendapatan Kotor,${activeData.grossRevenue}`,
      `Menu Terlaris,${activeData.topMenuName}`,
      "",
      "Periode,Pendapatan",
      ...chartData.map((item) => `${item.label},${item.revenue}`),
      "",
      "Peringkat,Menu,Terjual,Pendapatan",
      ...activeData.topMenus.map(
        (menu, index) =>
          `${index + 1},${menu.name},${menu.soldQty},${menu.revenue}`
      ),
    ];

    const blob = new Blob([lines.join("\n")], {
      type: "text/csv;charset=utf-8;",
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `laporan-penjualan-${
      period === "daily" ? selectedDate : selectedMonth
    }.csv`;
    link.click();
    URL.revokeObjectURL(url);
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
      {/* Header Dark Navy Manajer */}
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
              Dashboard Laporan Penjualan
            </h1>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <span className="rounded-full border border-[#5C4133] bg-[#3B2B23] px-4 py-1.5 text-xs font-medium text-[#F4D9C6]">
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
        {/* Bar Filter & Unduh Laporan */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-3">
            <div className="inline-flex rounded-xl bg-[#ECE7DF] p-1">
              <button
                type="button"
                onClick={() => setPeriod("daily")}
                className={`cursor-pointer rounded-lg px-4 py-2 text-xs font-semibold transition ${
                  period === "daily"
                    ? "bg-[#4A2B16] text-white shadow-xs"
                    : "text-[#6B5B4E] hover:text-[#1E1E1E]"
                }`}
              >
                Harian
              </button>
              <button
                type="button"
                onClick={() => setPeriod("monthly")}
                className={`cursor-pointer rounded-lg px-4 py-2 text-xs font-semibold transition ${
                  period === "monthly"
                    ? "bg-[#4A2B16] text-white shadow-xs"
                    : "text-[#6B5B4E] hover:text-[#1E1E1E]"
                }`}
              >
                Bulanan
              </button>
            </div>

            <label className="inline-flex items-center gap-2 rounded-xl border border-neutral-200/80 bg-white px-3.5 py-2 text-xs shadow-xs">
              <CalendarIcon />
              <span className="text-neutral-500">
                {period === "daily" ? "Tanggal:" : "Bulan:"}
              </span>
              {period === "daily" ? (
                <input
                  type="date"
                  value={selectedDate}
                  onChange={(e) => setSelectedDate(e.target.value)}
                  className="bg-transparent font-semibold text-[#1E1E1E] focus:outline-none"
                />
              ) : (
                <input
                  type="month"
                  value={selectedMonth}
                  onChange={(e) => setSelectedMonth(e.target.value)}
                  className="bg-transparent font-semibold text-[#1E1E1E] focus:outline-none"
                />
              )}
            </label>
          </div>

          <button
            type="button"
            onClick={handleDownloadReport}
            className="inline-flex cursor-pointer items-center gap-2 rounded-xl bg-[#0F766E] px-4 py-2.5 text-xs font-semibold text-white shadow-xs transition hover:bg-[#0D645D] active:scale-[0.99]"
          >
            <DownloadIcon />
            <span>Unduh Laporan</span>
          </button>
        </div>

        {/* 3 Kartu KPI Ringkasan */}
        <section
          aria-label="Ringkasan Penjualan"
          className="mt-6 grid grid-cols-1 gap-4 md:grid-cols-3"
        >
          {/* Total Transaksi */}
          <article className="flex items-start gap-4 rounded-2xl border border-neutral-200/75 bg-white p-5 shadow-[0_8px_24px_-12px_rgba(45,30,18,0.08)]">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#F4EFE6] text-[#6B4423]">
              <ReceiptCardIcon />
            </div>
            <div>
              <p className="text-xs font-medium text-neutral-500">
                Total Transaksi
              </p>
              <p className="mt-1 text-2xl font-extrabold tracking-tight text-[#1E1E1E]">
                {formatNumberId(activeData.totalTransactions)}{" "}
                <span className="text-xs font-medium text-neutral-400">
                  Trx
                </span>
              </p>
              <p className="mt-2 inline-flex items-center gap-1 text-xs font-semibold text-[#0F766E]">
                <TrendUpIcon className="h-3.5 w-3.5" />
                <span>
                  {period === "daily"
                    ? "+12,4% dari kemarin"
                    : "+9,8% dari bulan lalu"}
                </span>
              </p>
            </div>
          </article>

          {/* Pendapatan Kotor */}
          <article className="flex items-start gap-4 rounded-2xl border border-neutral-200/75 bg-white p-5 shadow-[0_8px_24px_-12px_rgba(45,30,18,0.08)]">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#E7F4F1] text-[#0F766E]">
              <TrendUpIcon />
            </div>
            <div>
              <p className="text-xs font-medium text-neutral-500">
                Pendapatan Kotor
              </p>
              <p className="mt-1 text-2xl font-extrabold tracking-tight text-[#1E1E1E]">
                {formatRupiah(activeData.grossRevenue)}
              </p>
              <p className="mt-2 inline-flex items-center gap-1 text-xs font-semibold text-[#0F766E]">
                <TrendUpIcon className="h-3.5 w-3.5" />
                <span>
                  {period === "daily"
                    ? "+8,2% dari kemarin"
                    : "+11,5% dari bulan lalu"}
                </span>
              </p>
            </div>
          </article>

          {/* Menu Terlaris */}
          <article className="flex items-start gap-4 rounded-2xl border border-neutral-200/75 bg-white p-5 shadow-[0_8px_24px_-12px_rgba(45,30,18,0.08)]">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#FDF3DF] text-[#D97706]">
              <StarBadgeIcon />
            </div>
            <div>
              <p className="text-xs font-medium text-neutral-500">
                Menu Terlaris
              </p>
              <p className="mt-1 text-2xl font-extrabold tracking-tight text-[#1E1E1E]">
                {activeData.topMenuName}
              </p>
              <p className="mt-2 inline-flex items-center gap-1 text-xs font-semibold text-[#0F766E]">
                <TrendUpIcon className="h-3.5 w-3.5" />
                <span>
                  {period === "daily"
                    ? `${formatNumberId(summary.daily.topMenuSoldToday)} item terjual hari ini`
                    : `${formatNumberId(summary.monthly.topMenuSoldMonth)} item terjual bulan ini`}
                </span>
              </p>
            </div>
          </article>
        </section>

        {/* Grafik Penjualan + Top 5 Menu Terlaris */}
        <section className="mt-6 grid grid-cols-1 overflow-hidden rounded-3xl border border-neutral-200/80 bg-white shadow-[0_12px_32px_-16px_rgba(45,30,18,0.1)] lg:grid-cols-12">
          {/* Grafik Bar */}
          <div className="p-6 sm:p-8 lg:col-span-7 xl:col-span-8">
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div>
                <p className="text-[11px] font-bold tracking-[0.14em] text-[#8B6F56] uppercase">
                  {period === "daily" ? "7 Hari Terakhir" : "6 Bulan Terakhir"}
                </p>
                <h2 className="mt-0.5 text-lg font-bold text-[#1E1E1E] sm:text-xl">
                  {period === "daily"
                    ? "Grafik Rekapitulasi Penjualan Mingguan"
                    : "Grafik Rekapitulasi Penjualan Bulanan"}
                </h2>
              </div>

              <span className="inline-flex items-center gap-2 text-xs font-medium text-neutral-500">
                <span className="h-2.5 w-2.5 rounded-full bg-[#5B351B]" />
                Pendapatan
              </span>
            </div>

            <div className="mt-8 flex gap-4">
              {/* Sumbu Y */}
              <div className="flex h-64 flex-col justify-between pb-7 text-right text-[11px] font-medium text-neutral-400">
                {yTicks.map((tick) => (
                  <span key={tick}>
                    {tick === 0 ? "0" : formatMillionShort(tick)}
                  </span>
                ))}
              </div>

              {/* Area Batang */}
              <div className="relative flex-1">
                {/* Gridlines horizontal */}
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-x-0 top-0 bottom-7 flex flex-col justify-between"
                >
                  {yTicks.map((tick) => (
                    <div
                      key={tick}
                      className="w-full border-b border-neutral-200/70"
                    />
                  ))}
                </div>

                <div className="relative z-10 flex h-64 items-end justify-around gap-2 sm:gap-4">
                  {chartData.map((point) => {
                    const heightPct = Math.max(
                      6,
                      Math.min(100, (point.revenue / yMax) * 100)
                    );
                    return (
                      <div
                        key={point.label}
                        className="group flex h-full flex-1 flex-col items-center justify-end"
                      >
                        <div className="flex h-[calc(100%-1.75rem)] w-full flex-col items-center justify-end">
                          <span className="mb-1.5 text-[11px] font-semibold text-neutral-600">
                            {formatMillionShort(point.revenue)}
                          </span>
                          <div
                            title={`${point.label}: ${formatRupiah(
                              point.revenue
                            )}`}
                            className="w-full max-w-[44px] rounded-t-xl bg-[#5B351B] transition-all duration-300 group-hover:bg-[#4A2B16]"
                            style={{ height: `${heightPct}%` }}
                          />
                        </div>
                        <span className="mt-2 h-5 text-xs font-medium text-neutral-500">
                          {point.label}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>

          {/* Top 5 Menu Terlaris */}
          <div className="border-t border-neutral-200/75 p-6 sm:p-8 lg:col-span-5 lg:border-t-0 lg:border-l xl:col-span-4">
            <p className="text-[11px] font-bold tracking-[0.14em] text-[#8B6F56] uppercase">
              Performa Menu
            </p>
            <h2 className="mt-0.5 text-lg font-bold text-[#1E1E1E] sm:text-xl">
              Top 5 Menu Terlaris
            </h2>

            <div className="mt-5 divide-y divide-neutral-100">
              {activeData.topMenus.map((menu, index) => {
                const rank = index + 1;
                return (
                  <div
                    key={menu.name}
                    className="flex items-center justify-between gap-3 py-3.5"
                  >
                    <div className="flex items-center gap-3">
                      <span
                        className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-xs font-bold ${formatRankBadgeClass(
                          rank
                        )}`}
                      >
                        {rank}
                      </span>
                      <div>
                        <p className="text-sm font-bold text-[#1E1E1E]">
                          {menu.name}
                        </p>
                        <p className="text-xs text-neutral-400">
                          {formatNumberId(menu.soldQty)} terjual
                        </p>
                      </div>
                    </div>

                    <p className="text-xs font-bold text-[#1E1E1E]">
                      {formatRupiah(menu.revenue)}
                    </p>
                  </div>
                );
              })}
            </div>
          </div>
        </section>
      </main>
    </div>
  );
}
