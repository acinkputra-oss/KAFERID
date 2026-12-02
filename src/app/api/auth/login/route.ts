import { NextResponse } from "next/server";
import { verifyDemoCredentials } from "@/lib/demo-users";
import { createSession } from "@/lib/session";

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as {
      username?: unknown;
      password?: unknown;
    };

    const username = typeof body.username === "string" ? body.username : "";
    const password = typeof body.password === "string" ? body.password : "";
    const hasUsername = Boolean(username.trim());
    const hasPassword = Boolean(password);

    if (!hasUsername && !hasPassword) {
      return NextResponse.json(
        { field: "both", error: "Username dan password wajib diisi." },
        { status: 400 }
      );
    }

    if (!hasUsername) {
      return NextResponse.json(
        { field: "username", error: "Username wajib diisi." },
        { status: 400 }
      );
    }

    if (!hasPassword) {
      return NextResponse.json(
        { field: "password", error: "Password wajib diisi." },
        { status: 400 }
      );
    }

    const result = verifyDemoCredentials(username, password);
    if (!result.ok) {
      return NextResponse.json(
        { field: result.field, error: result.error },
        { status: 401 }
      );
    }

    await createSession(result.user);

    return NextResponse.json({ user: result.user }, { status: 200 });
  } catch {
    return NextResponse.json(
      { error: "Permintaan login tidak valid." },
      { status: 400 }
    );
  }
}
