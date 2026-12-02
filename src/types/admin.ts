import type { MenuCategory } from "@/types/pos";

export type AdminItemKind = "menu" | "bahan";

export type MenuStatus = "Tersedia" | "Habis";
export type IngredientStatus = "Aman" | "Menipis" | "Habis";

export interface MenuRecipeIngredient {
  ingredientId: string;
  quantity: number;
}

export interface AdminMenuRecord {
  id: string;
  kind: "menu";
  code: string;
  name: string;
  category: MenuCategory;
  price: number;
  stock: number;
  status: MenuStatus;
  bannerBg: string;
  recipe?: MenuRecipeIngredient[];
}

export interface AdminIngredientRecord {
  id: string;
  kind: "bahan";
  name: string;
  category: "Bahan Baku";
  stock: number;
  minStock: number;
  unit: "gram" | "ml" | "pcs";
}

export type AdminInventoryRecord = AdminMenuRecord | AdminIngredientRecord;

export interface InventorySnapshot {
  records: AdminInventoryRecord[];
  lastUpdated: string;
}

export function getIngredientStatus(
  item: AdminIngredientRecord
): IngredientStatus {
  if (item.stock <= 0) return "Habis";
  if (item.stock <= item.minStock) return "Menipis";
  return "Aman";
}
