import { NextResponse, type NextRequest } from "next/server";
import {
  ADMIN_COOKIE_NAME,
  createAdminToken,
  getAdminCookieOptions,
  isValidAdminPin,
  verifyAdminPin,
} from "@/lib/auth";

type LoginBody = {
  pin?: unknown;
};

async function readBody(request: NextRequest) {
  try {
    return (await request.json()) as LoginBody;
  } catch {
    return null;
  }
}

export async function POST(request: NextRequest) {
  const body = await readBody(request);
  const pin = typeof body?.pin === "string" ? body.pin.trim() : "";

  if (!isValidAdminPin(pin)) {
    return NextResponse.json(
      { message: "PIN must be 4 to 6 numbers." },
      { status: 400 },
    );
  }

  try {
    if (!verifyAdminPin(pin)) {
      return NextResponse.json(
        { message: "PIN is not correct." },
        { status: 401 },
      );
    }

    const response = NextResponse.json({ authenticated: true });
    response.cookies.set(
      ADMIN_COOKIE_NAME,
      createAdminToken(),
      getAdminCookieOptions(),
    );

    return response;
  } catch (error) {
    return NextResponse.json(
      {
        message:
          error instanceof Error
            ? error.message
            : "Admin PIN login is not configured.",
      },
      { status: 500 },
    );
  }
}
