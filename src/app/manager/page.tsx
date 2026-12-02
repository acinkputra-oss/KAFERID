import { redirect } from "next/navigation";
import ManagerWorkspace from "@/components/ManagerWorkspace";
import { getSalesSummary } from "@/lib/sales-store";
import { getSession } from "@/lib/session";

export const dynamic = "force-dynamic";

export default async function ManagerPage() {
  const session = await getSession();
  if (!session) {
    redirect("/");
  }

  if (session.role === "kasir") {
    redirect("/pos");
  }

  if (session.role === "admin") {
    redirect("/admin");
  }

  const initialSummary = await getSalesSummary();
  return <ManagerWorkspace session={session} initialSummary={initialSummary} />;
}
