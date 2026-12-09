import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import {
  INITIAL_ADMIN_INVENTORY,
  MENU_BANNER_PALETTE,
} from "@/lib/admin-data";
import { getSupabaseAdmin } from "@/lib/supabase";
import type {
  AdminIngredientRecord,
  AdminInventoryRecord,
  AdminItemKind,
  AdminMenuRecord,
  InventorySnapshot,
  MenuRecipeIngredient,
  MenuStatus,
} from "@/types/admin";
import type { MenuCategory } from "@/types/pos";

const DATA_DIR = path.join(process.cwd(), "data");
const INVENTORY_FILE = path.join(DATA_DIR, "inventory.json");

let writeQueue: Promise<unknown> = Promise.resolve();

function formatTimestamp(): string {
  return new Date().toLocaleString("id-ID", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function createMenuCode(name: string): string {
  const words = name
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (words.length >= 2) {
    return `${words[0][0]}${words[1][0]}`.toUpperCase();
  }
  return name.trim().slice(0, 2).toUpperCase() || "MN";
}

function sanitizeRecipe(
  recipe: MenuRecipeIngredient[] | undefined,
  records: AdminInventoryRecord[]
): MenuRecipeIngredient[] {
  if (!Array.isArray(recipe)) return [];
  const validIngredientIds = new Set(
    records.filter((r) => r.kind === "bahan").map((r) => r.id)
  );
  const merged = new Map<string, number>();

  for (const item of recipe) {
    if (!item || typeof item.ingredientId !== "string") continue;
    if (!validIngredientIds.has(item.ingredientId)) continue;
    const qty = Math.round(Number(item.quantity) || 0);
    if (qty <= 0) continue;
    merged.set(item.ingredientId, (merged.get(item.ingredientId) ?? 0) + qty);
  }

  return Array.from(merged.entries()).map(([ingredientId, quantity]) => ({
    ingredientId,
    quantity,
  }));
}

function createInitialSnapshot(): InventorySnapshot {
  return {
    records: INITIAL_ADMIN_INVENTORY,
    lastUpdated: formatTimestamp(),
  };
}

interface SupabaseInventoryRow {
  id: string;
  kind: AdminItemKind;
  code: string | null;
  name: string;
  category: string;
  price: number;
  stock: number;
  min_stock: number;
  unit: "gram" | "ml" | "pcs" | null;
  status: MenuStatus | null;
  banner_bg: string | null;
  recipe: MenuRecipeIngredient[] | null;
  updated_at: string;
}

function rowToRecord(row: SupabaseInventoryRow): AdminInventoryRecord {
  if (row.kind === "menu") {
    return {
      id: row.id,
      kind: "menu",
      code: row.code ?? createMenuCode(row.name),
      name: row.name,
      category: row.category as MenuCategory,
      price: row.price,
      stock: row.stock,
      status: row.status ?? (row.stock <= 0 ? "Habis" : "Tersedia"),
      bannerBg: row.banner_bg ?? MENU_BANNER_PALETTE[0],
      recipe: Array.isArray(row.recipe) ? row.recipe : [],
    };
  }
  return {
    id: row.id,
    kind: "bahan",
    name: row.name,
    category: "Bahan Baku",
    stock: row.stock,
    minStock: row.min_stock,
    unit: row.unit ?? "gram",
  };
}

function recordToRow(record: AdminInventoryRecord) {
  if (record.kind === "menu") {
    return {
      id: record.id,
      kind: "menu",
      code: record.code,
      name: record.name,
      category: record.category,
      price: record.price,
      stock: record.stock,
      min_stock: 0,
      unit: null,
      status: record.status,
      banner_bg: record.bannerBg,
      recipe: record.recipe ?? [],
      updated_at: new Date().toISOString(),
    };
  }
  return {
    id: record.id,
    kind: "bahan",
    code: null,
    name: record.name,
    category: "Bahan Baku",
    price: 0,
    stock: record.stock,
    min_stock: record.minStock,
    unit: record.unit,
    status: null,
    banner_bg: null,
    recipe: [],
    updated_at: new Date().toISOString(),
  };
}

async function readSnapshotFromDisk(): Promise<InventorySnapshot> {
  const supabase = getSupabaseAdmin();
  if (supabase) {
    const { data, error } = await supabase
      .from("pos_inventory")
      .select("*")
      .order("updated_at", { ascending: false });
    if (!error && Array.isArray(data)) {
      return {
        records: (data as SupabaseInventoryRow[]).map(rowToRecord),
        lastUpdated: formatTimestamp(),
      };
    }
  }
  try {
    const raw = await readFile(INVENTORY_FILE, "utf8");
    const parsed = JSON.parse(raw) as InventorySnapshot;
    if (Array.isArray(parsed.records)) {
      const seedRecipes = new Map(
        INITIAL_ADMIN_INVENTORY.filter(
          (r): r is AdminMenuRecord => r.kind === "menu"
        ).map((r) => [r.id, r.recipe ?? []])
      );
      const normalizedRecords = parsed.records.map((record) => {
        if (record.kind === "menu" && record.recipe === undefined) {
          return {
            ...record,
            recipe: seedRecipes.get(record.id) ?? [],
          };
        }
        return record;
      });
      return {
        ...parsed,
        records: normalizedRecords,
      };
    }
  } catch {
    // File belum ada atau rusak -> buat ulang dari seed awal
  }

  const initial = createInitialSnapshot();
  await writeSnapshotToDisk(initial);
  return initial;
}

async function writeSnapshotToDisk(snapshot: InventorySnapshot): Promise<void> {
  const supabase = getSupabaseAdmin();
  if (supabase) {
    const rows = snapshot.records.map(recordToRow);
    const { error } = await supabase
      .from("pos_inventory")
      .upsert(rows, { onConflict: "id" });
    if (!error) {
      const ids = snapshot.records.map((r) => r.id);
      if (ids.length > 0) {
        await supabase
          .from("pos_inventory")
          .delete()
          .not("id", "in", `(${ids.map((id) => `"${id}"`).join(",")})`);
      }
      return;
    }
  }

  await mkdir(DATA_DIR, { recursive: true });
  await writeFile(INVENTORY_FILE, JSON.stringify(snapshot, null, 2), "utf8");
}

function enqueueMutation<T>(task: () => Promise<T>): Promise<T> {
  const next = writeQueue.then(task, task);
  writeQueue = next.catch(() => undefined);
  return next;
}

export async function getInventorySnapshot(): Promise<InventorySnapshot> {
  return readSnapshotFromDisk();
}

function generateNextId(
  records: AdminInventoryRecord[],
  kind: AdminItemKind
): string {
  const prefix = kind === "menu" ? "MN" : "BH";
  const maxNum = records
    .filter((r) => r.kind === kind && r.id.startsWith(prefix))
    .reduce((max, r) => {
      const parsed = Number(r.id.slice(prefix.length)) || 0;
      return Math.max(max, parsed);
    }, 0);
  return `${prefix}${String(maxNum + 1).padStart(2, "0")}`;
}

export interface CreateMenuInput {
  kind: "menu";
  name: string;
  category: MenuCategory;
  price: number;
  stock: number;
  status: MenuStatus;
  recipe?: MenuRecipeIngredient[];
}

export interface CreateIngredientInput {
  kind: "bahan";
  name: string;
  stock: number;
  minStock: number;
  unit: "gram" | "ml" | "pcs";
}

export async function createInventoryRecord(
  input: CreateMenuInput | CreateIngredientInput
): Promise<{ record: AdminInventoryRecord; snapshot: InventorySnapshot }> {
  return enqueueMutation(async () => {
    const current = await readSnapshotFromDisk();

    let newRecord: AdminInventoryRecord;
    if (input.kind === "menu") {
      const menuCount = current.records.filter((r) => r.kind === "menu").length;
      const effectiveStatus: MenuStatus =
        input.stock <= 0 ? "Habis" : input.status;
      newRecord = {
        id: generateNextId(current.records, "menu"),
        kind: "menu",
        code: createMenuCode(input.name),
        name: input.name.trim(),
        category: input.category,
        price: input.price,
        stock: effectiveStatus === "Habis" ? 0 : Math.max(1, input.stock),
        status: effectiveStatus,
        bannerBg: MENU_BANNER_PALETTE[menuCount % MENU_BANNER_PALETTE.length],
        recipe: sanitizeRecipe(input.recipe, current.records),
      } satisfies AdminMenuRecord;
    } else {
      newRecord = {
        id: generateNextId(current.records, "bahan"),
        kind: "bahan",
        name: input.name.trim(),
        category: "Bahan Baku",
        stock: Math.max(0, input.stock),
        minStock: Math.max(0, input.minStock),
        unit: input.unit,
      } satisfies AdminIngredientRecord;
    }

    const updated: InventorySnapshot = {
      records: [newRecord, ...current.records],
      lastUpdated: formatTimestamp(),
    };
    await writeSnapshotToDisk(updated);
    return { record: newRecord, snapshot: updated };
  });
}

export type UpdateRecordInput =
  | {
      kind: "menu";
      name: string;
      category: MenuCategory;
      price: number;
      stock: number;
      status: MenuStatus;
      recipe?: MenuRecipeIngredient[];
    }
  | {
      kind: "bahan";
      name: string;
      stock: number;
      minStock: number;
      unit: "gram" | "ml" | "pcs";
    }
  | {
      action: "restock";
      amount: number;
    };

export async function updateInventoryRecord(
  id: string,
  input: UpdateRecordInput
): Promise<{ record: AdminInventoryRecord; snapshot: InventorySnapshot } | null> {
  return enqueueMutation(async () => {
    const current = await readSnapshotFromDisk();
    const target = current.records.find((r) => r.id === id);
    if (!target) return null;

    let updatedRecord: AdminInventoryRecord;

    if ("action" in input) {
      if (target.kind !== "bahan") return null;
      updatedRecord = {
        ...target,
        stock: target.stock + Math.max(0, input.amount),
      };
    } else if (input.kind === "menu" && target.kind === "menu") {
      const normalizedStatus: MenuStatus =
        input.status === "Habis"
          ? "Habis"
          : input.stock <= 0
          ? "Habis"
          : "Tersedia";
      const normalizedStock =
        normalizedStatus === "Habis"
          ? 0
          : input.stock > 0
          ? input.stock
          : Math.max(1, target.stock || 10);

      updatedRecord = {
        ...target,
        code: createMenuCode(input.name),
        name: input.name.trim(),
        category: input.category,
        price: input.price,
        stock: normalizedStock,
        status: normalizedStatus,
        recipe:
          input.recipe !== undefined
            ? sanitizeRecipe(input.recipe, current.records)
            : target.recipe ?? [],
      };
    } else if (input.kind === "bahan" && target.kind === "bahan") {
      updatedRecord = {
        ...target,
        name: input.name.trim(),
        stock: Math.max(0, input.stock),
        minStock: Math.max(0, input.minStock),
        unit: input.unit,
      };
    } else {
      return null;
    }

    const updated: InventorySnapshot = {
      records: current.records.map((r) => (r.id === id ? updatedRecord : r)),
      lastUpdated: formatTimestamp(),
    };
    await writeSnapshotToDisk(updated);
    return { record: updatedRecord, snapshot: updated };
  });
}

export async function deleteInventoryRecord(
  id: string
): Promise<InventorySnapshot | null> {
  return enqueueMutation(async () => {
    const current = await readSnapshotFromDisk();
    const target = current.records.find((r) => r.id === id);
    if (!target) return null;

    const remainingRecords = current.records
      .filter((r) => r.id !== id)
      .map((record) => {
        if (target.kind === "bahan" && record.kind === "menu" && record.recipe) {
          return {
            ...record,
            recipe: record.recipe.filter((line) => line.ingredientId !== id),
          };
        }
        return record;
      });

    const updated: InventorySnapshot = {
      records: remainingRecords,
      lastUpdated: formatTimestamp(),
    };
    await writeSnapshotToDisk(updated);
    return updated;
  });
}

export async function checkoutPosItems(
  items: Array<{ menuId: string; quantity: number }>
): Promise<
  | {
      ok: true;
      snapshot: InventorySnapshot;
      purchasedItems: Array<{
        menuId: string;
        name: string;
        quantity: number;
        unitPrice: number;
      }>;
    }
  | { ok: false; error: string }
> {
  return enqueueMutation(async () => {
    const current = await readSnapshotFromDisk();
    const qtyById = new Map<string, number>();

    for (const item of items) {
      if (item.quantity <= 0) continue;
      qtyById.set(
        item.menuId,
        (qtyById.get(item.menuId) ?? 0) + item.quantity
      );
    }

    if (qtyById.size === 0) {
      return { ok: false, error: "Keranjang pesanan kosong." };
    }

    const purchasedItems: Array<{
      menuId: string;
      name: string;
      quantity: number;
      unitPrice: number;
    }> = [];
    const requiredIngredients = new Map<string, number>();

    for (const [menuId, qty] of qtyById.entries()) {
      const target = current.records.find(
        (r): r is AdminMenuRecord => r.id === menuId && r.kind === "menu"
      );
      if (!target) {
        return {
          ok: false,
          error:
            "Sebagian menu sudah dihapus oleh Admin. Daftar menu diperbarui.",
        };
      }
      if (target.status === "Habis" || target.stock < qty) {
        return {
          ok: false,
          error: `Stok "${target.name}" tidak mencukupi (tersisa ${target.stock}).`,
        };
      }

      for (const line of target.recipe ?? []) {
        const usedQty = line.quantity * qty;
        if (usedQty > 0) {
          requiredIngredients.set(
            line.ingredientId,
            (requiredIngredients.get(line.ingredientId) ?? 0) + usedQty
          );
        }
      }

      purchasedItems.push({
        menuId: target.id,
        name: target.name,
        quantity: qty,
        unitPrice: target.price,
      });
    }

    // Validasi kecukupan stok bahan baku otomatis sesuai resep
    for (const [ingredientId, neededQty] of requiredIngredients.entries()) {
      const ingredient = current.records.find(
        (r): r is AdminIngredientRecord =>
          r.id === ingredientId && r.kind === "bahan"
      );
      if (!ingredient) continue;
      if (ingredient.stock < neededQty) {
        return {
          ok: false,
          error: `Bahan baku "${ingredient.name}" tidak mencukupi (butuh ${neededQty} ${ingredient.unit}, tersisa ${ingredient.stock} ${ingredient.unit}).`,
        };
      }
    }

    const updatedRecords = current.records.map((record) => {
      if (record.kind === "menu") {
        const orderedQty = qtyById.get(record.id) ?? 0;
        if (orderedQty === 0) return record;

        const remaining = Math.max(0, record.stock - orderedQty);
        return {
          ...record,
          stock: remaining,
          status: remaining <= 0 ? ("Habis" as const) : record.status,
        };
      }

      const usedIngredientQty = requiredIngredients.get(record.id) ?? 0;
      if (usedIngredientQty === 0) return record;
      return {
        ...record,
        stock: Math.max(0, record.stock - usedIngredientQty),
      };
    });

    const updated: InventorySnapshot = {
      records: updatedRecords,
      lastUpdated: formatTimestamp(),
    };
    await writeSnapshotToDisk(updated);
    return { ok: true, snapshot: updated, purchasedItems };
  });
}
