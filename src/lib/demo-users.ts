import { timingSafeEqual } from "node:crypto";
import type { DemoUser } from "@/types/auth";

interface DemoUserRecord extends DemoUser {
  password: string;
}

export type DemoAuthResult =
  | { ok: true; user: DemoUser }
  | { ok: false; field: "username" | "password"; error: string };

const DEMO_USERS: DemoUserRecord[] = [
  {
    id: "usr-kasir-01",
    username: "kasir_01",
    password: "kasir123",
    name: "Rina Sari",
    role: "kasir",
    shift: "Shift Pagi (07:00 - 15:00)",
  },
  {
    id: "usr-admin-01",
    username: "admin",
    password: "admin123",
    name: "Budi Santoso",
    role: "admin",
    shift: "Akses Sistem Penuh",
  },
  {
    id: "usr-manajer-01",
    username: "manajer",
    password: "manajer123",
    name: "Dewi Lestari",
    role: "manajer",
    shift: "Manajer Operasional",
  },
];

function safeCompare(a: string, b: string): boolean {
  const bufA = Buffer.from(a, "utf8");
  const bufB = Buffer.from(b, "utf8");
  if (bufA.length !== bufB.length) return false;
  return timingSafeEqual(bufA, bufB);
}

export function verifyDemoCredentials(
  username: string,
  password: string
): DemoAuthResult {
  const trimmedUsername = username.trim();
  const normalizedUsername = trimmedUsername.toLowerCase();
  const matched = DEMO_USERS.find(
    (user) => user.username.toLowerCase() === normalizedUsername
  );

  if (!matched) {
    return {
      ok: false,
      field: "username",
      error: `Username "${trimmedUsername}" tidak terdaftar.`,
    };
  }

  if (!safeCompare(password, matched.password)) {
    return {
      ok: false,
      field: "password",
      error: `Password untuk username "${matched.username}" salah.`,
    };
  }

  return {
    ok: true,
    user: {
      id: matched.id,
      username: matched.username,
      name: matched.name,
      role: matched.role,
      shift: matched.shift,
    },
  };
}
