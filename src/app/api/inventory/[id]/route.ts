import { NextResponse } from "next/server";
import {
  deleteInventoryRecord,
  updateInventoryRecord,
} from "@/lib/inventory-store";
import { getSession } from "@/lib/session";
import type { MenuRecipeIngredient, MenuStatus } from "@/types/admin";
import type { MenuCategory } from "@/types/pos";

export async function PATCH(
  request: Request,
  context: RouteContext<"/api/inventory/[id]">
) {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  if (session.role === "kasir") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const { id } = await context.params;

  try {
    const body = (await request.json()) as Record<string, unknown>;

    if (body.action === "restock") {
      const amount = Number(body.amount);
      if (!Number.isFinite(amount) || amount <= 0) {
        return NextResponse.json(
          { error: "Jumlah tambah stok harus lebih dari 0." },
          { status: 400 }
        );
      }
      const updated = await updateInventoryRecord(id, {
        action: "restock",
        amount: Math.round(amount),
      });
      if (!updated) {
        return NextResponse.json(
          { error: "Data bahan tidak ditemukan." },
          { status: 404 }
        );
      }
      return NextResponse.json(updated, { status: 200 });
    }

    const name = typeof body.name === "string" ? body.name.trim() : "";
    if (!name) {
      return NextResponse.json(
        { error: "Nama wajib diisi." },
        { status: 400 }
      );
    }

    if (body.kind === "menu") {
      const allowedCategories: MenuCategory[] = [
        "Espresso Based",
        "Non-Coffee",
        "Pastry",
      ];
      const category = allowedCategories.includes(body.category as MenuCategory)
        ? (body.category as MenuCategory)
        : "Espresso Based";
      const price = Number(body.price);
      const stock = Number(body.stock ?? 10);
      const status: MenuStatus =
        body.status === "Habis" ? "Habis" : "Tersedia";
      const recipe = Array.isArray(body.recipe)
        ? (body.recipe as MenuRecipeIngredient[])
        : undefined;

      if (!Number.isFinite(price) || price <= 0) {
        return NextResponse.json(
          { error: "Harga menu harus lebih dari 0." },
          { status: 400 }
        );
      }

      const updated = await updateInventoryRecord(id, {
        kind: "menu",
        name,
        category,
        price: Math.round(price),
        stock: Number.isFinite(stock) ? Math.max(0, Math.round(stock)) : 10,
        status,
        recipe,
      });

      if (!updated) {
        return NextResponse.json(
          { error: "Data menu tidak ditemukan." },
          { status: 404 }
        );
      }
      return NextResponse.json(updated, { status: 200 });
    }

    const stock = Number(body.stock ?? 0);
    const minStock = Number(body.minStock ?? 0);
    const allowedUnits = ["gram", "ml", "pcs"] as const;
    const unit = allowedUnits.includes(body.unit as (typeof allowedUnits)[number])
      ? (body.unit as (typeof allowedUnits)[number])
      : "gram";

    const updated = await updateInventoryRecord(id, {
      kind: "bahan",
      name,
      stock: Number.isFinite(stock) ? Math.max(0, Math.round(stock)) : 0,
      minStock: Number.isFinite(minStock)
        ? Math.max(0, Math.round(minStock))
        : 0,
      unit,
    });

    if (!updated) {
      return NextResponse.json(
        { error: "Data bahan tidak ditemukan." },
        { status: 404 }
      );
    }
    return NextResponse.json(updated, { status: 200 });
  } catch {
    return NextResponse.json(
      { error: "Permintaan pembaruan tidak valid." },
      { status: 400 }
    );
  }
}

export async function DELETE(
  _request: Request,
  context: RouteContext<"/api/inventory/[id]">
) {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  if (session.role === "kasir") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const { id } = await context.params;
  const snapshot = await deleteInventoryRecord(id);
  if (!snapshot) {
    return NextResponse.json(
      { error: "Data tidak ditemukan." },
      { status: 404 }
    );
  }

  return NextResponse.json({ ok: true, snapshot }, { status: 200 });
}
