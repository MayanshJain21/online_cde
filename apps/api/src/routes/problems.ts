import { Router } from "express";
import { z } from "zod";
import { prisma, readTestCase } from "@oj/db";
import { HttpError } from "../middleware/error.js";

export const problemsRouter = Router();

const listQuery = z.object({
  difficulty: z.enum(["EASY", "MEDIUM", "HARD"]).optional(),
  tag: z.string().trim().min(1).optional(),
  q: z.string().trim().min(1).optional(),
});

// GET /api/problems?difficulty=EASY&tag=strings&q=sum
problemsRouter.get("/", async (req, res) => {
  const { difficulty, tag, q } = listQuery.parse(req.query);

  const problems = await prisma.problem.findMany({
    where: {
      difficulty,
      tags: tag ? { has: tag } : undefined,
      title: q ? { contains: q, mode: "insensitive" } : undefined,
    },
    select: { id: true, slug: true, title: true, difficulty: true, tags: true },
    orderBy: { id: "asc" },
  });

  // Acceptance rate per problem: accepted submissions / all judged submissions.
  const counts = await prisma.submission.groupBy({
    by: ["problemId", "verdict"],
    where: { status: "DONE" },
    _count: { _all: true },
  });
  const stats = new Map<number, { total: number; accepted: number }>();
  for (const c of counts) {
    const s = stats.get(c.problemId) ?? { total: 0, accepted: 0 };
    s.total += c._count._all;
    if (c.verdict === "ACCEPTED") s.accepted += c._count._all;
    stats.set(c.problemId, s);
  }

  // Which of these the logged-in user has solved (for the ✓ mark in the list).
  const solved = new Set<number>();
  if (req.user) {
    const rows = await prisma.submission.findMany({
      where: { userId: req.user.userId, verdict: "ACCEPTED" },
      select: { problemId: true },
      distinct: ["problemId"],
    });
    rows.forEach((r) => solved.add(r.problemId));
  }

  res.json({
    problems: problems.map((p) => {
      const s = stats.get(p.id) ?? { total: 0, accepted: 0 };
      return {
        ...p,
        submissions: s.total,
        acceptance: s.total ? Math.round((s.accepted / s.total) * 1000) / 10 : null, // percent, 1 decimal
        solved: solved.has(p.id),
      };
    }),
  });
});

// GET /api/problems/tags → every tag in use, for the filter dropdown
problemsRouter.get("/tags", async (_req, res) => {
  const rows = await prisma.problem.findMany({ select: { tags: true } });
  res.json({ tags: [...new Set(rows.flatMap((r) => r.tags))].sort() });
});

// GET /api/problems/:slug → full statement + sample tests (hidden tests are never sent)
problemsRouter.get("/:slug", async (req, res) => {
  const problem = await prisma.problem.findUnique({
    where: { slug: req.params.slug },
    include: { testCases: { where: { isSample: true }, orderBy: { order: "asc" } } },
  });
  if (!problem) throw new HttpError(404, "Problem not found");

  const { testCases, createdAt: _c, updatedAt: _u, ...fields } = problem;
  const samples = await Promise.all(testCases.map((t) => readTestCase(problem.id, t.order)));

  const solved = req.user
    ? !!(await prisma.submission.findFirst({
        where: { userId: req.user.userId, problemId: problem.id, verdict: "ACCEPTED" },
        select: { id: true },
      }))
    : false;

  res.json({ problem: { ...fields, samples, solved } });
});
