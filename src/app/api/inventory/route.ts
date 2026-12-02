import { NextResponse } from "next/server";
import {
  createInventoryRecord,
  getInventorySnapshot,
} from "@/lib/inventory-store";
import { getSession } from "@/lib/session";
import type { MenuRecipeIngredient, MenuStatus } from "@/types/admin";
import type { MenuCategory } from "@/types/pos";

export const dynamic = "force-dynamic";

export async function GET() {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const snapshot = await getInventorySnapshot();
  return NextResponse.json(snapshot, { status: 200 });
}

export async function POST(request: Request) {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  if (session.role === "kasir") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  try {
    const body = (await request.json()) as Record<string, unknown>;
    const kind = body.kind === "bahan" ? "bahan" : "menu";
    const name = typeof body.name === "string" ? body.name.trim() : "";

    if (!name) {
      return NextResponse.json(
        { error: "Nama menu atau bahan wajib diisi." },
        { status: 400 }
      );
    }

    if (kind === "menu") {
      const allowedCategories: MenuCategory[] = [
        "Espresso Based",
        "Non-Coffee",
        "Pastry",
      ];
      const category = allowedCategories.includes(body.category as MenuCategory)
        ? (body.category as MenuCategory)
        : "Espresso Based";
      const price = Number(body.price);
      const stock = Number(body.stock ?? 15);
      const status: MenuStatus =
        body.status === "Habis" ? "Habis" : "Tersedia";
      const recipe = Array.isArray(body.recipe)
        ? (body.recipe as MenuRecipeIngredient[])
        : [];

      if (!Number.isFinite(price) || price <= 0) {
        return NextResponse.json(
          { error: "Harga menu harus lebih dari 0." },
          { status: 400 }
        );
      }

      const result = await createInventoryRecord({
        kind: "menu",
        name,
        category,
        price: Math.round(price),
        stock: Number.isFinite(stock) ? Math.max(0, Math.round(stock)) : 15,
        status,
        recipe,
      });

      return NextResponse.json(result, { status: 201 });
    }

    const stock = Number(body.stock ?? 0);
    const minStock = Number(body.minStock ?? 0);
    const allowedUnits = ["gram", "ml", "pcs"] as const;
    const unit = allowedUnits.includes(body.unit as (typeof allowedUnits)[number])
      ? (body.unit as (typeof allowedUnits)[number])
      : "gram";

    const result = await createInventoryRecord({
      kind: "bahan",
      name,
      stock: Number.isFinite(stock) ? Math.max(0, Math.round(stock)) : 0,
      minStock: Number.isFinite(minStock)
        ? Math.max(0, Math.round(minStock))
        : 0,
      unit,
    });

    return NextResponse.json(result, { status: 201 });
  } catch {
    return NextResponse.json(
      { error: "Data yang dikirim tidak valid." },
      { status: 400 }
    );
  }
}
