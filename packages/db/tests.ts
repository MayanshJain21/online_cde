import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

// Test data lives on disk: <TESTS_DIR>/<problemId>/<order>.in and .out
// Shared by the API (to show samples), the seed script and the judge worker.
const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
export const testsRoot = path.resolve(repoRoot, process.env.TESTS_DIR ?? "data/tests");

export function problemTestsDir(problemId: number) {
  return path.join(testsRoot, String(problemId));
}

export function testFilePaths(problemId: number, order: number) {
  const dir = problemTestsDir(problemId);
  return { input: path.join(dir, `${order}.in`), output: path.join(dir, `${order}.out`) };
}

export async function readTestCase(problemId: number, order: number) {
  const p = testFilePaths(problemId, order);
  const [input, output] = await Promise.all([fs.readFile(p.input, "utf8"), fs.readFile(p.output, "utf8")]);
  return { input, output };
}
