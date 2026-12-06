import { PrismaClient } from "@prisma/client";

// One shared client for the API and the worker.
export const prisma = new PrismaClient();
export * from "@prisma/client";
export * from "./tests.js";
