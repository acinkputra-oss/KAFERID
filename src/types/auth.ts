export const SESSION_COOKIE_NAME = "kaferid_session";

export type UserRole = "kasir" | "admin" | "manajer";

export interface DemoUser {
  id: string;
  username: string;
  name: string;
  role: UserRole;
  shift: string;
}

export interface SessionPayload {
  userId: string;
  username: string;
  name: string;
  role: UserRole;
  exp: number;
}
