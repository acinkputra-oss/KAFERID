export interface SaleLineItem {
  menuId: string;
  name: string;
  quantity: number;
  unitPrice: number;
}

export interface SalesTransaction {
  id: string;
  items: SaleLineItem[];
  subtotal: number;
  tax: number;
  total: number;
  createdAt: string;
}

export interface ChartBarPoint {
  label: string;
  revenue: number;
}

export interface TopMenuStat {
  name: string;
  soldQty: number;
  revenue: number;
}

export interface SalesSummary {
  daily: {
    totalTransactions: number;
    grossRevenue: number;
    topMenuName: string;
    topMenuSoldToday: number;
    weeklyChart: ChartBarPoint[];
    topMenus: TopMenuStat[];
  };
  monthly: {
    totalTransactions: number;
    grossRevenue: number;
    topMenuName: string;
    topMenuSoldMonth: number;
    monthlyChart: ChartBarPoint[];
    topMenus: TopMenuStat[];
  };
}
