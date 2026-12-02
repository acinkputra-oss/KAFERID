import { NextResponse } from "next/server";
import { getSalesSummary } from "@/lib/sales-store";
import { getSession } from "@/lib/session";

export const dynamic = "force-dynamic";

export async function GET() {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  if (session.role === "kasir") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const summary = await getSalesSummary();
  return NextResponse.json(summary, { status: 200 });
}
