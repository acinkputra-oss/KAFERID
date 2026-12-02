export type MenuCategory = "Espresso Based" | "Non-Coffee" | "Pastry";

export interface MenuItem {
  id: string;
  code: string;
  name: string;
  category: MenuCategory;
  price: number;
  initialStock: number;
  bannerBg: string;
}

export interface CartItem {
  menuId: string;
  name: string;
  category: MenuCategory;
  unitPrice: number;
  quantity: number;
}

export type PaymentMethod = "tunai" | "qris";

export interface ReceiptData {
  orderNumber: string;
  cashierName: string;
  items: CartItem[];
  subtotal: number;
  tax: number;
  total: number;
  paymentMethod: PaymentMethod;
  cashReceived: number;
  change: number;
  paidAt: string;
}
