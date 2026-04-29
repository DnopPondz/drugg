import jwt, { type JwtPayload, type SignOptions } from "jsonwebtoken";

export const AUTH_COOKIE_NAME = "auth-token";
export const ADMIN_COOKIE_NAME = "medicine-admin-token";
export const TOKEN_MAX_AGE = 60 * 60 * 24 * 7;
export const ADMIN_TOKEN_MAX_AGE = 60 * 60 * 12;

export type AuthTokenPayload = {
  userId: string;
  email: string;
  role: string;
};

export type AdminTokenPayload = {
  scope: "medicine-admin";
};

export type PublicUser = {
  id: string;
  name: string;
  email: string;
  role: string;
  bio: string;
  avatarUrl: string;
  createdAt: string;
  updatedAt: string;
};

const tokenOptions: SignOptions = {
  expiresIn: "7d",
};

function getJwtSecret() {
  const secret = process.env.JWT_SECRET;

  if (!secret) {
    throw new Error("Please define JWT_SECRET in .env.local");
  }

  return secret;
}

export function createAuthToken(payload: AuthTokenPayload) {
  return jwt.sign(payload, getJwtSecret(), tokenOptions);
}

export function createAdminToken() {
  return jwt.sign({ scope: "medicine-admin" }, getJwtSecret(), {
    expiresIn: "12h",
  });
}

export function verifyAuthToken(token?: string): AuthTokenPayload | null {
  if (!token) {
    return null;
  }

  try {
    const decoded = jwt.verify(token, getJwtSecret()) as JwtPayload;

    if (
      typeof decoded.userId !== "string" ||
      typeof decoded.email !== "string" ||
      typeof decoded.role !== "string"
    ) {
      return null;
    }

    return {
      userId: decoded.userId,
      email: decoded.email,
      role: decoded.role,
    };
  } catch {
    return null;
  }
}

export function verifyAdminToken(token?: string): AdminTokenPayload | null {
  if (!token) {
    return null;
  }

  try {
    const decoded = jwt.verify(token, getJwtSecret()) as JwtPayload;

    if (decoded.scope !== "medicine-admin") {
      return null;
    }

    return {
      scope: "medicine-admin",
    };
  } catch {
    return null;
  }
}

export function getAuthCookieOptions() {
  return {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax" as const,
    path: "/",
    maxAge: TOKEN_MAX_AGE,
  };
}

export function getAdminCookieOptions() {
  return {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax" as const,
    path: "/",
    maxAge: ADMIN_TOKEN_MAX_AGE,
  };
}

export function getClearCookieOptions() {
  return {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax" as const,
    path: "/",
    maxAge: 0,
  };
}

export function getAdminClearCookieOptions() {
  return {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax" as const,
    path: "/",
    maxAge: 0,
  };
}

export function isValidAdminPin(pin: string) {
  return /^\d{4,6}$/.test(pin);
}

export function verifyAdminPin(pin: string) {
  const configuredPin = process.env.ADMIN_PIN;

  if (!configuredPin) {
    throw new Error("Please define ADMIN_PIN in .env.local");
  }

  return isValidAdminPin(pin) && pin === configuredPin;
}

export function isValidEmail(email: string) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

export function isValidUrl(value: string) {
  if (!value) {
    return true;
  }

  try {
    const url = new URL(value);
    return url.protocol === "http:" || url.protocol === "https:";
  } catch {
    return false;
  }
}

function stringValue(value: unknown, fallback = "") {
  if (typeof value === "string") {
    return value;
  }

  if (value === null || value === undefined) {
    return fallback;
  }

  return String(value);
}

function dateValue(value: unknown) {
  if (value instanceof Date) {
    return value.toISOString();
  }

  if (typeof value === "string") {
    return value;
  }

  return "";
}

export function toPublicUser(user: unknown): PublicUser {
  const maybeDocument = user as {
    toObject?: () => Record<string, unknown>;
  };
  const source =
    typeof maybeDocument.toObject === "function"
      ? maybeDocument.toObject()
      : (user as Record<string, unknown>);
  const rawId = source._id ?? source.id;

  return {
    id: stringValue(rawId),
    name: stringValue(source.name),
    email: stringValue(source.email),
    role: stringValue(source.role, "user"),
    bio: stringValue(source.bio),
    avatarUrl: stringValue(source.avatarUrl),
    createdAt: dateValue(source.createdAt),
    updatedAt: dateValue(source.updatedAt),
  };
}
