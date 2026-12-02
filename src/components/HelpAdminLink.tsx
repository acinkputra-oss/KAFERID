"use client";

import { useState } from "react";

export default function HelpAdminLink() {
  const [open, setOpen] = useState(false);

  return (
    <div className="relative">
      <span>
        Butuh bantuan?{" "}
        <button
          type="button"
          onClick={() => setOpen((prev) => !prev)}
          className="cursor-pointer font-medium text-neutral-500 underline-offset-2 transition hover:text-[#4A2B16] hover:underline focus:outline-none"
        >
          Hubungi Admin
        </button>
      </span>

      {open && (
        <div
          role="dialog"
          aria-label="Informasi Bantuan Admin"
          className="absolute right-0 bottom-7 z-20 w-64 rounded-2xl border border-neutral-200 bg-white p-4 text-left text-xs text-neutral-600 shadow-lg"
        >
          <div className="flex items-start justify-between gap-2">
            <p className="font-semibold text-[#1E1E1E]">Bantuan Akses POS</p>
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="cursor-pointer text-neutral-400 hover:text-neutral-700"
              aria-label="Tutup bantuan"
            >
              ✕
            </button>
          </div>
          <p className="mt-1.5 leading-relaxed text-neutral-500">
            Jika lupa username atau password, hubungi Admin shift. Untuk mode
            demo, gunakan salah satu akun berikut:
          </p>
          <ul className="mt-2 space-y-1 rounded-xl bg-[#FAF9F6] p-2.5 font-mono text-[11px] text-neutral-700">
            <li>kasir_01 / kasir123</li>
            <li>admin / admin123</li>
            <li>manajer / manajer123</li>
          </ul>
        </div>
      )}
    </div>
  );
}
