import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { getSupabaseAdmin } from "@/lib/supabase";
import type {
  ChartBarPoint,
  SalesSummary,
  SalesTransaction,
  TopMenuStat,
} from "@/types/sales";

const DATA_DIR = path.join(process.cwd(), "data");
const SALES_FILE = path.join(DATA_DIR, "sales.json");

let writeQueue: Promise<unknown> = Promise.resolve();

const DAY_LABELS = ["Min", "Sen", "Sel", "Rab", "Kam", "Jum", "Sab"];
const MONTH_LABELS = [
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

async function readTransactions(): Promise<SalesTransaction[]> {
  const supabase = getSupabaseAdmin();
  if (supabase) {
    const { data, error } = await supabase
      .from("pos_sales")
      .select("*")
      .order("created_at", { ascending: false });
    if (!error && Array.isArray(data)) {
      return data.map((row) => ({
        id: String(row.id),
        items: Array.isArray(row.items) ? row.items : [],
        subtotal: Number(row.subtotal) || 0,
        tax: Number(row.tax) || 0,
        total: Number(row.total) || 0,
        createdAt: String(row.created_at),
      }));
    }
  }

  try {
    const raw = await readFile(SALES_FILE, "utf8");
    const parsed = JSON.parse(raw) as SalesTransaction[];
    if (Array.isArray(parsed)) return parsed;
  } catch {
    // Belum ada transaksi tersimpan
  }
  return [];
}

async function writeTransactions(list: SalesTransaction[]): Promise<void> {
  await mkdir(DATA_DIR, { recursive: true });
  await writeFile(SALES_FILE, JSON.stringify(list, null, 2), "utf8");
}

export async function recordPosSale(
  items: Array<{
    menuId: string;
    name: string;
    quantity: number;
    unitPrice: number;
  }>
): Promise<void> {
  const subtotal = items.reduce(
    (sum, item) => sum + item.unitPrice * item.quantity,
    0
  );
  const tax = Math.round(subtotal * 0.1);
  const total = subtotal + tax;

  const task = async () => {
    const entry: SalesTransaction = {
      id: `TRX-${Date.now()}`,
      items,
      subtotal,
      tax,
      total,
      createdAt: new Date().toISOString(),
    };

    const supabase = getSupabaseAdmin();
    if (supabase) {
      const { error } = await supabase.from("pos_sales").insert({
        id: entry.id,
        items: entry.items,
        subtotal: entry.subtotal,
        tax: entry.tax,
        total: entry.total,
        created_at: entry.createdAt,
      });
      if (!error) return;
    }

    const existing = await readTransactions();
    await writeTransactions([entry, ...existing]);
  };

  const next = writeQueue.then(task, task);
  writeQueue = next.catch(() => undefined);
  await next;
}

function toLocalDateKey(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function toLocalMonthKey(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  return `${y}-${m}`;
}

function aggregateTopMenus(transactions: SalesTransaction[]): TopMenuStat[] {
  const menuMap = new Map<string, TopMenuStat>();

  for (const tx of transactions) {
    for (const line of tx.items) {
      const prev = menuMap.get(line.name);
      const lineRevenue = line.unitPrice * line.quantity;
      if (prev) {
        prev.soldQty += line.quantity;
        prev.revenue += lineRevenue;
      } else {
        menuMap.set(line.name, {
          name: line.name,
          soldQty: line.quantity,
          revenue: lineRevenue,
        });
      }
    }
  }

  return Array.from(menuMap.values())
    .sort((a, b) => b.soldQty - a.soldQty)
    .slice(0, 5);
}

export async function getSalesSummary(options?: {
  date?: string | null;
  month?: string | null;
}): Promise<SalesSummary> {
  const transactions = await readTransactions();
  const now = new Date();

  let targetDate = now;
  if (options?.date && /^\d{4}-\d{2}-\d{2}$/.test(options.date)) {
    const [y, m, d] = options.date.split("-").map(Number);
    targetDate = new Date(y, m - 1, d);
  }

  let targetMonthDate = new Date(now.getFullYear(), now.getMonth(), 1);
  if (options?.month && /^\d{4}-\d{2}$/.test(options.month)) {
    const [y, m] = options.month.split("-").map(Number);
    targetMonthDate = new Date(y, m - 1, 1);
  }

  const diffToMonday = (targetDate.getDay() + 6) % 7;
  const monday = new Date(targetDate);
  monday.setDate(targetDate.getDate() - diffToMonday);
  const weekKeys = new Set<string>();
  for (let offset = 0; offset < 7; offset += 1) {
    const d = new Date(monday);
    d.setDate(monday.getDate() + offset);
    weekKeys.add(toLocalDateKey(d));
  }

  const currentMonthKey = toLocalMonthKey(targetMonthDate);

  const weeklyTransactions = transactions.filter((tx) =>
    weekKeys.has(toLocalDateKey(new Date(tx.createdAt)))
  );
  const monthlyTransactions = transactions.filter(
    (tx) => toLocalMonthKey(new Date(tx.createdAt)) === currentMonthKey
  );

  // Grafik 7 hari (Senin - Minggu pada minggu dari tanggal yang dipilih)
  const dailyRevenueByDate = new Map<string, number>();
  for (const tx of transactions) {
    const key = toLocalDateKey(new Date(tx.createdAt));
    dailyRevenueByDate.set(key, (dailyRevenueByDate.get(key) ?? 0) + tx.total);
  }

  const weeklyChart: ChartBarPoint[] = [];
  for (let offset = 0; offset < 7; offset += 1) {
    const d = new Date(monday);
    d.setDate(monday.getDate() + offset);
    const key = toLocalDateKey(d);
    weeklyChart.push({
      label: DAY_LABELS[d.getDay()],
      revenue: dailyRevenueByDate.get(key) ?? 0,
    });
  }

  // Grafik per tanggal dalam bulan yang dipilih (1..jumlah hari di bulan tsb)
  const monthDailyRevenueByDate = new Map<string, number>();
  for (const tx of monthlyTransactions) {
    const key = toLocalDateKey(new Date(tx.createdAt));
    monthDailyRevenueByDate.set(
      key,
      (monthDailyRevenueByDate.get(key) ?? 0) + tx.total
    );
  }

  const year = targetMonthDate.getFullYear();
  const monthIdx = targetMonthDate.getMonth();
  const daysInMonth = new Date(year, monthIdx + 1, 0).getDate();

  const monthlyChart: ChartBarPoint[] = [];
  for (let day = 1; day <= daysInMonth; day += 1) {
    const d = new Date(year, monthIdx, day);
    const key = toLocalDateKey(d);
    monthlyChart.push({
      label: String(day),
      revenue: monthDailyRevenueByDate.get(key) ?? 0,
    });
  }

  const dailyTopMenus = aggregateTopMenus(weeklyTransactions);
  const monthlyTopMenus = aggregateTopMenus(monthlyTransactions);

  const bestDaily = dailyTopMenus[0];
  const bestMonthly = monthlyTopMenus[0];

  return {
    daily: {
      totalTransactions: weeklyTransactions.length,
      grossRevenue: weeklyTransactions.reduce((sum, tx) => sum + tx.total, 0),
      topMenuName: bestDaily?.name ?? "Belum ada",
      topMenuSoldToday: bestDaily?.soldQty ?? 0,
      weeklyChart,
      topMenus: dailyTopMenus,
    },
    monthly: {
      totalTransactions: monthlyTransactions.length,
      grossRevenue: monthlyTransactions.reduce((sum, tx) => sum + tx.total, 0),
      topMenuName: bestMonthly?.name ?? "Belum ada",
      topMenuSoldMonth: bestMonthly?.soldQty ?? 0,
      monthlyChart,
      topMenus: monthlyTopMenus,
    },
  };
}
