import { NextResponse } from "next/server";
import { getSalesSummary } from "@/lib/sales-store";
import { getSession } from "@/lib/session";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  if (session.role === "kasir") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const { searchParams } = new URL(request.url);
  const date = searchParams.get("date");
  const month = searchParams.get("month");

  const summary = await getSalesSummary({ date, month });
  return NextResponse.json(summary, { status: 200 });
}
