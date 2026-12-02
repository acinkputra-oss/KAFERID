import type { CartItem } from "@/types/pos";

export const INITIAL_DEMO_CART: CartItem[] = [
  {
    menuId: "MN01",
    name: "Aren Latte",
    category: "Espresso Based",
    unitPrice: 24000,
    quantity: 2,
  },
  {
    menuId: "MN06",
    name: "Croissant",
    category: "Pastry",
    unitPrice: 22000,
    quantity: 1,
  },
];

export function formatNumberId(amount: number): string {
  return new Intl.NumberFormat("id-ID").format(amount);
}

export function formatRupiah(amount: number): string {
  return `Rp ${formatNumberId(amount)}`;
}
