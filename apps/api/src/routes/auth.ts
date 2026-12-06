import { Router } from "express";
import { z } from "zod";
import { prisma } from "@oj/db";
import { hashPassword, checkPassword, signToken, setAuthCookie, clearAuthCookie } from "../lib/auth.js";
import { requireAuth } from "../middleware/auth.js";
import { HttpError } from "../middleware/error.js";

export const authRouter = Router();

const signupSchema = z.object({
  username: z
    .string()
    .trim()
    .min(3, "At least 3 characters")
    .max(20, "At most 20 characters")
    .regex(/^[a-zA-Z0-9_]+$/, "Only letters, numbers and _"),
  email: z.string().trim().toLowerCase().email("Invalid email"),
  password: z.string().min(8, "At least 8 characters").max(72, "At most 72 characters"),
});

const loginSchema = z.object({
  // Users can log in with either username or email.
  identifier: z.string().trim().min(1),
  password: z.string().min(1),
});

// Never send passwordHash to the client.
const publicUser = { id: true, username: true, email: true, role: true, createdAt: true } as const;

authRouter.post("/signup", async (req, res) => {
  const data = signupSchema.parse(req.body);

  const taken = await prisma.user.findFirst({
    where: { OR: [{ username: data.username }, { email: data.email }] },
    select: { username: true },
  });
  if (taken) {
    throw new HttpError(409, taken.username === data.username ? "Username already taken" : "Email already registered");
  }

  const user = await prisma.user.create({
    data: { username: data.username, email: data.email, passwordHash: await hashPassword(data.password) },
    select: publicUser,
  });

  setAuthCookie(res, signToken({ userId: user.id, role: user.role }));
  res.status(201).json({ user });
});

authRouter.post("/login", async (req, res) => {
  const { identifier, password } = loginSchema.parse(req.body);

  const user = await prisma.user.findFirst({
    where: { OR: [{ username: identifier }, { email: identifier.toLowerCase() }] },
  });
  // Same message for "no such user" and "wrong password", so attackers can't probe which accounts exist.
  if (!user || !(await checkPassword(password, user.passwordHash))) {
    throw new HttpError(401, "Invalid username/email or password");
  }

  setAuthCookie(res, signToken({ userId: user.id, role: user.role }));
  const { passwordHash: _omit, ...safe } = user;
  res.json({ user: safe });
});

authRouter.post("/logout", (_req, res) => {
  clearAuthCookie(res);
  res.json({ ok: true });
});

authRouter.get("/me", requireAuth, async (req, res) => {
  const user = await prisma.user.findUnique({ where: { id: req.user!.userId }, select: publicUser });
  if (!user) {
    clearAuthCookie(res);
    throw new HttpError(401, "Account no longer exists");
  }
  res.json({ user });
});
