import { NextResponse } from "next/server";
import {
  ADMIN_COOKIE_NAME,
  getAdminClearCookieOptions,
} from "@/lib/auth";

export async function POST() {
  const response = NextResponse.json({ authenticated: false });
  response.cookies.set(
    ADMIN_COOKIE_NAME,
    "",
    getAdminClearCookieOptions(),
  );

  return response;
}
