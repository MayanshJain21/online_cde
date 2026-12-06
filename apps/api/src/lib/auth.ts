import jwt from "jsonwebtoken";
import bcrypt from "bcryptjs";
import type { Response } from "express";
import { env } from "../env.js";

export const COOKIE_NAME = "oj_token";
const TOKEN_TTL_SECONDS = 7 * 24 * 60 * 60; // 7 days

export interface TokenPayload {
  userId: number;
  role: "USER" | "ADMIN";
}

export const hashPassword = (plain: string) => bcrypt.hash(plain, 12);
export const checkPassword = (plain: string, hash: string) => bcrypt.compare(plain, hash);

export function signToken(payload: TokenPayload): string {
  return jwt.sign(payload, env.jwtSecret, { expiresIn: TOKEN_TTL_SECONDS });
}

export function verifyToken(token: string): TokenPayload | null {
  try {
    return jwt.verify(token, env.jwtSecret) as TokenPayload;
  } catch {
    return null;
  }
}

// httpOnly: JavaScript in the page can't read it (protects against XSS token theft).
// sameSite=lax: the browser won't send it on cross-site POSTs (basic CSRF protection).
export function setAuthCookie(res: Response, token: string) {
  res.cookie(COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: env.isProd,
    maxAge: TOKEN_TTL_SECONDS * 1000,
  });
}

export function clearAuthCookie(res: Response) {
  res.clearCookie(COOKIE_NAME);
}
