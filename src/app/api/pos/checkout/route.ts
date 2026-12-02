import { NextResponse } from "next/server";
import { checkoutPosItems } from "@/lib/inventory-store";
import { recordPosSale } from "@/lib/sales-store";
import { getSession } from "@/lib/session";

export async function POST(request: Request) {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = (await request.json()) as {
      items?: Array<{ menuId?: unknown; quantity?: unknown }>;
    };

    const rawItems = Array.isArray(body.items) ? body.items : [];
    const items = rawItems
      .map((item) => ({
        menuId: typeof item.menuId === "string" ? item.menuId : "",
        quantity: Number(item.quantity) || 0,
      }))
      .filter((item) => item.menuId && item.quantity > 0);

    const result = await checkoutPosItems(items);
    if (!result.ok) {
      return NextResponse.json({ error: result.error }, { status: 409 });
    }

    await recordPosSale(result.purchasedItems);

    return NextResponse.json({ snapshot: result.snapshot }, { status: 200 });
  } catch {
    return NextResponse.json(
      { error: "Permintaan checkout tidak valid." },
      { status: 400 }
    );
  }
}
