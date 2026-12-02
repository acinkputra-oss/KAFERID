import { redirect } from "next/navigation";
import LoginForm from "@/components/LoginForm";
import HelpAdminLink from "@/components/HelpAdminLink";
import { getSession } from "@/lib/session";

function CloudIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.9}
      strokeLinecap="round"
      strokeLinejoin="round"
      className="h-4 w-4 text-[#1D706B]"
      aria-hidden="true"
    >
      <path d="M17.5 19H9a7 7 0 1 1 6.71-9h1.79a4.5 4.5 0 1 1 0 9Z" />
      <path d="m10 14 1.5 1.5L15 12" />
    </svg>
  );
}

export default async function Home() {
  const session = await getSession();
  if (session) {
    if (session.role === "admin") redirect("/admin");
    if (session.role === "manajer") redirect("/manager");
    redirect("/pos");
  }

  return (
    <div className="relative flex min-h-screen flex-col justify-between overflow-hidden bg-[#F7F5F0] px-5 py-5 sm:px-8 sm:py-7">
      {/* Ornamen lingkaran lembut di sudut kiri atas & kanan bawah */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-28 -left-28 h-80 w-80 rounded-full border-[28px] border-[#ECE8DF]/75"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -right-28 -bottom-28 h-80 w-80 rounded-full border-[26px] border-[#E8ECE8]/80"
      />

      {/* Bar atas: Status Cloud Synced */}
      <header className="relative z-10 flex justify-end">
        <div className="inline-flex items-center gap-2 rounded-full border border-neutral-200/80 bg-white/95 px-4 py-1.5 text-xs shadow-[0_4px_14px_rgba(0,0,0,0.04)] backdrop-blur-sm">
          <CloudIcon />
          <span>
            <strong className="font-semibold text-[#1D706B]">Online</strong>
            <span className="text-neutral-500"> - Cloud Synced</span>
          </span>
        </div>
      </header>

      {/* Konten utama: Kartu Login */}
      <main className="relative z-10 my-6 flex flex-1 items-center justify-center">
        <LoginForm />
      </main>

      {/* Bar bawah: Versi & Bantuan */}
      <footer className="relative z-10 flex flex-wrap items-center justify-between gap-2 text-xs text-neutral-400">
        <span>POS Coffee Shop v2.4</span>
        <HelpAdminLink />
      </footer>
    </div>
  );
}
