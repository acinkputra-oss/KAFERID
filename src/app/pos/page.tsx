import { redirect } from "next/navigation";
import PosWorkspace from "@/components/PosWorkspace";
import { getInventorySnapshot } from "@/lib/inventory-store";
import { getSession } from "@/lib/session";

export const dynamic = "force-dynamic";

export default async function PosPage() {
  const session = await getSession();
  if (!session) {
    redirect("/");
  }

  const snapshot = await getInventorySnapshot();
  return <PosWorkspace session={session} initialSnapshot={snapshot} />;
}
