import express from "express"; // Express 5: errors thrown in async handlers reach errorHandler automatically
import cors from "cors";
import cookieParser from "cookie-parser";
import { env } from "./env.js";
import { loadUser } from "./middleware/auth.js";
import { errorHandler } from "./middleware/error.js";
import { authRouter } from "./routes/auth.js";
import { problemsRouter } from "./routes/problems.js";

export const app = express();

app.use(cors({ origin: env.webOrigin, credentials: true })); // credentials = allow the cookie
app.use(express.json({ limit: "100kb" }));
app.use(cookieParser());
app.use(loadUser);

app.get("/api/health", (_req, res) => res.json({ ok: true }));
app.use("/api/auth", authRouter);
app.use("/api/problems", problemsRouter);

app.use((_req, res) => res.status(404).json({ error: "Not found" }));
app.use(errorHandler);
