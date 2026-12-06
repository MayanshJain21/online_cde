// Seeds the problem bank: `npm run db:seed` (safe to run again; it updates in place).
import fs from "node:fs/promises";
import { prisma } from "../index.js";
import { problemTestsDir, testFilePaths } from "../tests.js";
import { makeRng } from "./rng.js";
import { problems } from "./problems.js";

for (const [index, p] of problems.entries()) {
  const { samples, hidden, solve, ...fields } = p;

  const problem = await prisma.problem.upsert({
    where: { slug: p.slug },
    create: fields,
    update: fields,
  });

  // Same seed per problem every run → identical test files every run.
  const inputs = [...samples, ...hidden(makeRng(1000 + index))];

  const dir = problemTestsDir(problem.id);
  await fs.rm(dir, { recursive: true, force: true });
  await fs.mkdir(dir, { recursive: true });
  for (const [i, input] of inputs.entries()) {
    const paths = testFilePaths(problem.id, i + 1);
    await fs.writeFile(paths.input, input);
    await fs.writeFile(paths.output, solve(input));
  }

  await prisma.$transaction([
    prisma.testCase.deleteMany({ where: { problemId: problem.id } }),
    prisma.testCase.createMany({
      data: inputs.map((_, i) => ({ problemId: problem.id, order: i + 1, isSample: i < samples.length })),
    }),
  ]);

  console.log(`✔ ${p.difficulty.padEnd(6)} ${p.title.padEnd(32)} ${samples.length} samples + ${inputs.length - samples.length} hidden`);
}

await prisma.$disconnect();
