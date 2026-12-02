import { redirect } from "next/navigation";
import AdminWorkspace from "@/components/AdminWorkspace";
import { getInventorySnapshot } from "@/lib/inventory-store";
import { getSession } from "@/lib/session";

export const dynamic = "force-dynamic";

export default async function AdminPage() {
  const session = await getSession();
  if (!session) {
    redirect("/");
  }

  if (session.role === "kasir") {
    redirect("/pos");
  }

  if (session.role === "manajer") {
    redirect("/manager");
  }

  const initialSnapshot = await getInventorySnapshot();
  return <AdminWorkspace session={session} initialSnapshot={initialSnapshot} />;
}
