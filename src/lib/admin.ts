import { NextResponse, type NextRequest } from "next/server";
import { ADMIN_COOKIE_NAME, verifyAdminToken } from "@/lib/auth";

export function requireAdmin(request: NextRequest) {
  const token = request.cookies.get(ADMIN_COOKIE_NAME)?.value;
  const payload = verifyAdminToken(token);

  if (!payload) {
    return NextResponse.json(
      { message: "Admin PIN login is required." },
      { status: 401 },
    );
  }

  return null;
}
