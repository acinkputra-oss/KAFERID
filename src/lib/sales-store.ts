import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import type {
  SalesSummary,
  SalesTransaction,
  TopMenuStat,
} from "@/types/sales";

const DATA_DIR = path.join(process.cwd(), "data");
const SALES_FILE = path.join(DATA_DIR, "sales.json");

let writeQueue: Promise<unknown> = Promise.resolve();

const BASE_WEEKLY_CHART = [
  { label: "Sen", revenue: 3_200_000 },
  { label: "Sel", revenue: 3_900_000 },
  { label: "Rab", revenue: 3_500_000 },
  { label: "Kam", revenue: 4_400_000 },
  { label: "Jum", revenue: 4_000_000 },
  { label: "Sab", revenue: 5_000_000 },
  { label: "Min", revenue: 4_850_000 },
];

const BASE_MONTHLY_CHART = [
  { label: "Jul", revenue: 88_500_000 },
  { label: "Agu", revenue: 94_200_000 },
  { label: "Sep", revenue: 91_800_000 },
  { label: "Okt", revenue: 102_400_000 },
  { label: "Nov", revenue: 112_600_000 },
  { label: "Des", revenue: 118_500_000 },
];

const BASE_TOP_MENUS: TopMenuStat[] = [
  { name: "Aren Latte", soldQty: 186, revenue: 4_464_000 },
  { name: "Caffe Latte", soldQty: 152, revenue: 3_800_000 },
  { name: "Americano", soldQty: 128, revenue: 2_560_000 },
  { name: "Matcha Latte", soldQty: 94, revenue: 2_444_000 },
  { name: "Espresso", soldQty: 87, revenue: 1_566_000 },
];

async function readTransactions(): Promise<SalesTransaction[]> {
  try {
    const raw = await readFile(SALES_FILE, "utf8");
    const parsed = JSON.parse(raw) as SalesTransaction[];
    if (Array.isArray(parsed)) return parsed;
  } catch {
    // Belum ada transaksi live tersimpan
  }
  return [];
}

async function writeTransactions(list: SalesTransaction[]): Promise<void> {
  await mkdir(DATA_DIR, { recursive: true });
  await writeFile(SALES_FILE, JSON.stringify(list, null, 2), "utf8");
}

export async function recordPosSale(
  items: Array<{ menuId: string; name: string; quantity: number; unitPrice: number }>
): Promise<void> {
  const subtotal = items.reduce(
    (sum, item) => sum + item.unitPrice * item.quantity,
    0
  );
  const tax = Math.round(subtotal * 0.1);
  const total = subtotal + tax;

  const task = async () => {
    const existing = await readTransactions();
    const entry: SalesTransaction = {
      id: `TRX-${Date.now()}`,
      items,
      subtotal,
      tax,
      total,
      createdAt: new Date().toISOString(),
    };
    await writeTransactions([entry, ...existing]);
  };

  const next = writeQueue.then(task, task);
  writeQueue = next.catch(() => undefined);
  await next;
}

export async function getSalesSummary(): Promise<SalesSummary> {
  const liveTransactions = await readTransactions();

  const liveTrxCount = liveTransactions.length;
  const liveRevenue = liveTransactions.reduce((sum, tx) => sum + tx.total, 0);

  const menuMap = new Map<string, TopMenuStat>();
  for (const item of BASE_TOP_MENUS) {
    menuMap.set(item.name, { ...item });
  }

  for (const tx of liveTransactions) {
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

  const dailyTopMenus = Array.from(menuMap.values())
    .sort((a, b) => b.soldQty - a.soldQty)
    .slice(0, 5);

  const weeklyChart = BASE_WEEKLY_CHART.map((point, index) =>
    index === BASE_WEEKLY_CHART.length - 1
      ? { ...point, revenue: point.revenue + liveRevenue }
      : point
  );

  const monthlyTopMenus = dailyTopMenus.map((item) => ({
    name: item.name,
    soldQty: item.soldQty * 24,
    revenue: item.revenue * 24,
  }));

  const monthlyChart = BASE_MONTHLY_CHART.map((point, index) =>
    index === BASE_MONTHLY_CHART.length - 1
      ? { ...point, revenue: point.revenue + liveRevenue }
      : point
  );

  const bestDaily = dailyTopMenus[0] ?? BASE_TOP_MENUS[0];
  const bestMonthly = monthlyTopMenus[0] ?? bestDaily;

  return {
    daily: {
      totalTransactions: 142 + liveTrxCount,
      grossRevenue: 4_850_000 + liveRevenue,
      topMenuName: bestDaily.name,
      topMenuSoldToday: bestDaily.soldQty,
      weeklyChart,
      topMenus: dailyTopMenus,
    },
    monthly: {
      totalTransactions: 3420 + liveTrxCount,
      grossRevenue: 118_500_000 + liveRevenue,
      topMenuName: bestMonthly.name,
      topMenuSoldMonth: bestMonthly.soldQty,
      monthlyChart,
      topMenus: monthlyTopMenus,
    },
  };
}
