"use client";

import { useRouter } from "next/navigation";
import { FormEvent, useState } from "react";

type ErrorField = "username" | "password" | "both" | null;

function CoffeeCupIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.8}
      strokeLinecap="round"
      strokeLinejoin="round"
      className="h-7 w-7 text-white"
      aria-hidden="true"
    >
      <path d="M17 8h1a4 4 0 1 1 0 8h-1" />
      <path d="M3 8h14v9a4 4 0 0 1-4 4H7a4 4 0 0 1-4-4Z" />
      <line x1="6" y1="2" x2="6" y2="4" />
      <line x1="10" y1="2" x2="10" y2="4" />
      <line x1="14" y1="2" x2="14" y2="4" />
    </svg>
  );
}

function UserIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.75}
      strokeLinecap="round"
      strokeLinejoin="round"
      className="h-[18px] w-[18px]"
      aria-hidden="true"
    >
      <path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2" />
      <circle cx="12" cy="7" r="4" />
    </svg>
  );
}

function LockIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.75}
      strokeLinecap="round"
      strokeLinejoin="round"
      className="h-[18px] w-[18px]"
      aria-hidden="true"
    >
      <rect width="18" height="11" x="3" y="11" rx="2" ry="2" />
      <path d="M7 11V7a5 5 0 0 1 10 0v4" />
    </svg>
  );
}

function EyeIcon({ open }: { open: boolean }) {
  if (open) {
    return (
      <svg
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth={1.75}
        strokeLinecap="round"
        strokeLinejoin="round"
        className="h-[18px] w-[18px]"
        aria-hidden="true"
      >
        <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94" />
        <path d="M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19" />
        <line x1="1" y1="1" x2="23" y2="23" />
      </svg>
    );
  }

  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.75}
      strokeLinecap="round"
      strokeLinejoin="round"
      className="h-[18px] w-[18px]"
      aria-hidden="true"
    >
      <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
      <circle cx="12" cy="12" r="3" />
    </svg>
  );
}

export default function LoginForm() {
  const router = useRouter();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [errorField, setErrorField] = useState<ErrorField>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const hasUsernameError = errorField === "username" || errorField === "both";
  const hasPasswordError = errorField === "password" || errorField === "both";

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError(null);
    setErrorField(null);

    const trimmedUser = username.trim();
    if (!trimmedUser && !password) {
      setErrorField("both");
      setError("Username dan password belum diisi.");
      return;
    }

    if (!trimmedUser) {
      setErrorField("username");
      setError("Username belum diisi.");
      return;
    }

    if (!password) {
      setErrorField("password");
      setError("Password belum diisi.");
      return;
    }

    setIsSubmitting(true);
    try {
      const response = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username: trimmedUser, password }),
      });

      const data = (await response.json()) as {
        field?: ErrorField;
        error?: string;
        user?: { role?: string };
      };

      if (!response.ok) {
        setErrorField(data.field ?? null);
        setError(data.error ?? "Gagal masuk. Silakan coba lagi.");
        return;
      }

      const role = data.user?.role;
      if (role === "admin") {
        router.push("/admin");
      } else if (role === "manajer") {
        router.push("/manager");
      } else {
        router.push("/pos");
      }
      router.refresh();
    } catch {
      setError("Tidak dapat terhubung ke server.");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <section
      aria-label="Form Masuk POS Coffee Shop"
      className="w-full max-w-[430px] rounded-[26px] border border-neutral-200/70 bg-white px-7 py-9 shadow-[0_24px_60px_-15px_rgba(45,30,18,0.08)] sm:px-10 sm:py-11"
    >
      <div className="flex flex-col items-center text-center">
        <div className="mb-5 flex h-14 w-14 items-center justify-center rounded-2xl bg-[#4A2B16] shadow-[0_8px_20px_-6px_rgba(74,43,22,0.5)]">
          <CoffeeCupIcon />
        </div>

        <p className="text-[11px] font-bold tracking-[0.16em] text-[#1D706B] uppercase">
          Sistem Kasir Terintegrasi
        </p>

        <h1 className="mt-1.5 text-[25px] font-extrabold tracking-tight text-[#1E1E1E] sm:text-[27px]">
          POS COFFEE SHOP
        </h1>

        <p className="mt-1 text-sm text-neutral-500">
          Silakan masuk menggunakan akun terdaftar
        </p>
      </div>

      <form onSubmit={handleSubmit} className="mt-7 space-y-4" noValidate>
        <div>
          <label
            htmlFor="username"
            className="mb-1.5 block text-xs font-semibold text-neutral-700"
          >
            Username
          </label>
          <div className="relative">
            <span
              className={`pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3.5 ${
                hasUsernameError ? "text-red-500" : "text-neutral-400"
              }`}
            >
              <UserIcon />
            </span>
            <input
              id="username"
              name="username"
              type="text"
              autoComplete="username"
              aria-invalid={hasUsernameError}
              value={username}
              onChange={(e) => {
                setUsername(e.target.value);
                if (hasUsernameError) {
                  setError(null);
                  setErrorField(null);
                }
              }}
              placeholder="kasir_01"
              className={`w-full rounded-xl border py-3 pr-4 pl-10 text-sm text-neutral-900 placeholder:text-neutral-400 transition focus:bg-white focus:ring-2 focus:outline-none ${
                hasUsernameError
                  ? "border-red-400 bg-red-50/40 focus:border-red-500 focus:ring-red-500/15"
                  : "border-neutral-200 bg-[#FAFAFA] focus:border-[#4A2B16] focus:ring-[#4A2B16]/15"
              }`}
            />
          </div>
          {error && errorField === "username" && (
            <p role="alert" className="mt-1.5 text-xs font-medium text-red-600">
              {error}
            </p>
          )}
        </div>

        <div>
          <label
            htmlFor="password"
            className="mb-1.5 block text-xs font-semibold text-neutral-700"
          >
            Password
          </label>
          <div className="relative">
            <span
              className={`pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3.5 ${
                hasPasswordError ? "text-red-500" : "text-neutral-400"
              }`}
            >
              <LockIcon />
            </span>
            <input
              id="password"
              name="password"
              type={showPassword ? "text" : "password"}
              autoComplete="current-password"
              aria-invalid={hasPasswordError}
              value={password}
              onChange={(e) => {
                setPassword(e.target.value);
                if (hasPasswordError) {
                  setError(null);
                  setErrorField(null);
                }
              }}
              placeholder="••••••••"
              className={`w-full rounded-xl border py-3 pr-11 pl-10 text-sm text-neutral-900 placeholder:text-neutral-400 transition focus:bg-white focus:ring-2 focus:outline-none ${
                hasPasswordError
                  ? "border-red-400 bg-red-50/40 focus:border-red-500 focus:ring-red-500/15"
                  : "border-neutral-200 bg-[#FAFAFA] focus:border-[#4A2B16] focus:ring-[#4A2B16]/15"
              }`}
            />
            <button
              type="button"
              onClick={() => setShowPassword((prev) => !prev)}
              aria-label={
                showPassword ? "Sembunyikan password" : "Lihat password"
              }
              className="absolute inset-y-0 right-0 flex items-center pr-3.5 text-neutral-400 transition hover:text-neutral-600 focus:outline-none"
            >
              <EyeIcon open={showPassword} />
            </button>
          </div>
          {error && errorField === "password" && (
            <p role="alert" className="mt-1.5 text-xs font-medium text-red-600">
              {error}
            </p>
          )}
        </div>

        {error && (errorField === "both" || errorField === null) && (
          <div
            role="alert"
            className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-700"
          >
            {error}
          </div>
        )}

        <button
          type="submit"
          disabled={isSubmitting}
          className="mt-2 flex w-full cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-[#4A2B16] px-4 py-3.5 text-white shadow-[0_6px_18px_-6px_rgba(74,43,22,0.55)] transition hover:bg-[#3A2110] active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-70"
        >
          {isSubmitting ? (
            <span className="text-sm font-semibold tracking-wide">
              MEMPROSES...
            </span>
          ) : (
            <>
              <span className="text-sm font-bold tracking-wider">MASUK</span>
              <span className="text-xs font-medium tracking-wide text-white/90">
                (LOG IN)
              </span>
            </>
          )}
        </button>
      </form>

      <p className="mt-5 text-center text-[11px] text-neutral-400">
        Akses aman untuk Kasir, Admin, dan Manajer
      </p>
    </section>
  );
}
