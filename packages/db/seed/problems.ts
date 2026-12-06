import type { Difficulty } from "@prisma/client";
import { tokens, type Rng } from "./rng.js";

export interface SeedProblem {
  slug: string;
  title: string;
  difficulty: Difficulty;
  tags: string[];
  timeLimitMs: number;
  memoryLimitMb: number;
  statement: string;
  inputFormat: string;
  outputFormat: string;
  constraints: string;
  /** Inputs shown to users as examples (also judged). */
  samples: string[];
  /** Hidden inputs, generated deterministically. */
  hidden: (rng: Rng) => string[];
  /** Reference solution: produces the expected output for any input. */
  solve: (input: string) => string;
}

const lines = (...rows: (string | number)[]) => rows.join("\n") + "\n";
const linesOf = (rows: (string | number)[]) => rows.join("\n") + "\n"; // for huge outputs (no spread)
const yesNo =(b: boolean) => (b ? "YES" : "NO");

export const problems: SeedProblem[] = [
  // ───────────────────────────── EASY ─────────────────────────────
  {
    slug: "add-two-numbers",
    title: "Add Two Numbers",
    difficulty: "EASY",
    tags: ["math", "implementation"],
    timeLimitMs: 1000,
    memoryLimitMb: 256,
    statement:
      "You are given two integers **a** and **b**. Print their sum.\n\nThe numbers can be very large, so pick a data type that can hold them.",
    inputFormat: "A single line with two integers `a` and `b`, separated by a space.",
    outputFormat: "Print one integer: `a + b`.",
    constraints: "- -10^18 ≤ a, b ≤ 10^18",
    samples: ["3 5\n", "-7 2\n"],
    hidden: (r) => [
      "0 0\n",
      "1000000000000000000 1000000000000000000\n",
      "-1000000000000000000 -1000000000000000000\n",
      "1000000000000000000 -1000000000000000000\n",
      ...Array.from({ length: 4 }, () => `${r.bigint(-(10n ** 18n), 10n ** 18n)} ${r.bigint(-(10n ** 18n), 10n ** 18n)}\n`),
    ],
    solve: (input) => {
      const [a, b] = tokens(input).map(BigInt);
      return lines((a + b).toString());
    },
  },
  {
    slug: "reverse-a-string",
    title: "Reverse a String",
    difficulty: "EASY",
    tags: ["strings"],
    timeLimitMs: 1000,
    memoryLimitMb: 256,
    statement: "You are given a word made of lowercase English letters. Print it written backwards.",
    inputFormat: "A single line containing the string `s`.",
    outputFormat: "Print the reversed string.",
    constraints: "- 1 ≤ |s| ≤ 10^5\n- `s` contains only lowercase letters `a`–`z`",
    samples: ["judge\n", "level\n"],
    hidden: (r) => ["a\n", "ab\n", r.word(10) + "\n", r.word(1000) + "\n", r.word(100000) + "\n", "z".repeat(100000) + "\n"],
    solve: (input) => lines(tokens(input)[0].split("").reverse().join("")),
  },
  {
    slug: "palindrome-check",
    title: "Palindrome Check",
    difficulty: "EASY",
    tags: ["strings", "two-pointers"],
    timeLimitMs: 1000,
    memoryLimitMb: 256,
    statement:
      "A word is a **palindrome** if it reads the same from left to right and from right to left, like `racecar`.\n\nDecide whether the given word is a palindrome.",
    inputFormat: "A single line containing the string `s`.",
    outputFormat: "Print `YES` if `s` is a palindrome, otherwise print `NO`.",
    constraints: "- 1 ≤ |s| ≤ 10^5\n- `s` contains only lowercase letters `a`–`z`",
    samples: ["racecar\n", "judge\n"],
    hidden: (r) => {
      const pal = (half: string, odd: boolean) => half + (odd ? r.word(1) : "") + half.split("").reverse().join("");
      const almost = pal(r.word(49999), false).split("");
      almost[1234] = almost[1234] === "a" ? "b" : "a"; // one wrong character far from the middle
      return ["a\n", "ab\n", "aa\n", pal(r.word(500), true) + "\n", r.word(1000) + "\n", pal(r.word(50000), false) + "\n", almost.join("") + "\n"];
    },
    solve: (input) => {
      const s = tokens(input)[0];
      return lines(yesNo(s === s.split("").reverse().join("")));
    },
  },
  {
    slug: "balanced-brackets",
    title: "Balanced Brackets",
    difficulty: "EASY",
    tags: ["stack", "strings"],
    timeLimitMs: 1000,
    memoryLimitMb: 256,
    statement:
      "You are given a string made only of the brackets `()`, `[]` and `{}`.\n\nThe string is **balanced** if every opening bracket is closed by the same type of bracket, and brackets close in the right order. For example `([]{})` is balanced, but `([)]` and `((` are not.",
    inputFormat: "A single line containing the string `s`.",
    outputFormat: "Print `YES` if `s` is balanced, otherwise print `NO`.",
    constraints: "- 1 ≤ |s| ≤ 10^5\n- `s` contains only the characters `()[]{}`",
    samples: ["([]{})\n", "([)]\n"],
    hidden: (r) => {
      const balanced = (pairs: number) => {
        let out = "";
        const stack: string[] = [];
        let opened = 0;
        while (opened < pairs || stack.length) {
          if (opened < pairs && (stack.length === 0 || r.next() < 0.5)) {
            const p = r.pick(["()", "[]", "{}"]);
            out += p[0];
            stack.push(p[1]);
            opened++;
          } else out += stack.pop();
        }
        return out;
      };
      const big = balanced(50000);
      return [
        "(\n",
        ")\n",
        "()\n",
        "{[()]}\n",
        "((((((((((\n",
        balanced(1000) + "\n",
        big + "\n",
        big.slice(0, -1) + "\n", // one closing bracket missing
        "(".repeat(50000) + "]".repeat(50000) + "\n",
      ];
    },
    solve: (input) => {
      const s = tokens(input)[0];
      const match: Record<string, string> = { ")": "(", "]": "[", "}": "{" };
      const stack: string[] = [];
      for (const c of s) {
        if (c in match) {
          if (stack.pop() !== match[c]) return lines("NO");
        } else stack.push(c);
      }
      return lines(yesNo(stack.length === 0));
    },
  },
  {
    slug: "two-sum",
    title: "Two Sum",
    difficulty: "EASY",
    tags: ["arrays", "hashing"],
    timeLimitMs: 1000,
    memoryLimitMb: 256,
    statement:
      "You are given an array of `n` integers and a number `target`.\n\nFind two **different positions** `i < j` such that `a[i] + a[j] = target`. It is guaranteed that exactly one such pair exists.",
    inputFormat: "The first line has two integers `n` and `target`.\nThe second line has `n` integers `a[1], a[2], ..., a[n]`.",
    outputFormat: "Print the two positions `i` and `j` (1-indexed, `i < j`), separated by a space.",
    constraints: "- 2 ≤ n ≤ 10^5\n- 1 ≤ a[i] ≤ 10^9\n- 2 ≤ target ≤ 2·10^9\n- Exactly one valid pair exists",
    samples: ["4 9\n2 7 11 15\n", "3 6\n3 2 4\n"],
    hidden: (r) => {
      // Build arrays with random values, then check that exactly one pair hits the target.
      const make = (n: number, maxVal: number) => {
        for (;;) {
          const a = r.array(n, 1, maxVal);
          const i = r.int(0, n - 2);
          const j = r.int(i + 1, n - 1);
          const target = a[i] + a[j];
          const seen = new Map<number, number>();
          let pairs = 0;
          for (const v of a) {
            pairs += seen.get(target - v) ?? 0;
            seen.set(v, (seen.get(v) ?? 0) + 1);
          }
          if (pairs === 1) return `${n} ${target}\n${a.join(" ")}\n`;
        }
      };
      return [
        "2 10\n4 6\n",
        "2 2\n1 1\n",
        "5 9\n1 2 3 4 5\n", // only 4 + 5 = 9
        make(10, 100),
        make(1000, 1_000_000_000),
        make(100000, 1_000_000_000),
        make(100000, 1_000_000_000),
      ];
    },
    solve: (input) => {
      const t = tokens(input).map(Number);
      const [n, target] = t;
      const pos = new Map<number, number>();
      for (let j = 1; j <= n; j++) {
        const v = t[j + 1];
        const i = pos.get(target - v);
        if (i !== undefined) return lines(`${i} ${j}`);
        if (!pos.has(v)) pos.set(v, j);
      }
      throw new Error("two-sum: no pair");
    },
  },
  {
    slug: "first-occurrence",
    title: "First Occurrence",
    difficulty: "EASY",
    tags: ["binary-search", "arrays"],
    timeLimitMs: 1000,
    memoryLimitMb: 256,
    statement:
      "You are given a **sorted** array of `n` integers (it may contain repeated values) and `q` questions.\n\nEach question gives a number `x`. Print the position of the **first** element equal to `x`, or `-1` if `x` is not in the array.\n\nChecking every element for every question is too slow for the largest tests.",
    inputFormat:
      "The first line has `n` and `q`.\nThe second line has the `n` sorted integers.\nEach of the next `q` lines has one integer `x`.",
    outputFormat: "For each question print one line: the 1-indexed position, or `-1`.",
    constraints: "- 1 ≤ n, q ≤ 2·10^5\n- -10^9 ≤ a[i], x ≤ 10^9\n- a[1] ≤ a[2] ≤ ... ≤ a[n]",
    samples: ["6 4\n1 3 3 3 7 9\n3\n9\n4\n1\n"],
    hidden: (r) => {
      const make = (n: number, q: number, lo: number, hi: number) => {
        const a = r.array(n, lo, hi).sort((x, y) => x - y);
        const qs = Array.from({ length: q }, () => (r.next() < 0.6 ? r.pick(a) : r.int(lo - 5, hi + 5)));
        return `${n} ${q}\n${a.join(" ")}\n${qs.join("\n")}\n`;
      };
      return [
        "1 2\n5\n5\n6\n",
        "5 3\n2 2 2 2 2\n2\n1\n3\n",
        make(100, 100, -50, 50),
        make(1000, 1000, -1_000_000_000, 1_000_000_000),
        make(200000, 200000, -1000, 1000),
        make(200000, 200000, -1_000_000_000, 1_000_000_000),
      ];
    },
    solve: (input) => {
      const t = tokens(input).map(Number);
      const [n, q] = t;
      const a = t.slice(2, 2 + n);
      const out: number[] = [];
      for (let k = 0; k < q; k++) {
        const x = t[2 + n + k];
        let lo = 0,
          hi = n; // first index with a[i] >= x
        while (lo < hi) {
          const mid = (lo + hi) >> 1;
          if (a[mid] < x) lo = mid + 1;
          else hi = mid;
        }
        out.push(lo < n && a[lo] === x ? lo + 1 : -1);
      }
      return linesOf(out);
    },
  },

  // ──────────────────────────── MEDIUM ────────────────────────────
  {
    slug: "count-primes",
    title: "Count Primes",
    difficulty: "MEDIUM",
    tags: ["math", "sieve"],
    timeLimitMs: 1000,
    memoryLimitMb: 256,
    statement:
      "A **prime** is a whole number greater than 1 whose only divisors are 1 and itself (2, 3, 5, 7, 11, ...).\n\nCount how many primes are less than or equal to `n`.",
    inputFormat: "A single integer `n`.",
    outputFormat: "Print the number of primes `p` with `p ≤ n`.",
    constraints: "- 1 ≤ n ≤ 5·10^6",
    samples: ["10\n", "1\n"],
    hidden: (r) => ["2\n", "3\n", "100\n", `${r.int(1000, 100000)}\n`, "1000000\n", `${r.int(4_000_000, 5_000_000)}\n`, "5000000\n"],
    solve: (input) => {
      const n = Number(tokens(input)[0]);
      if (n < 2) return lines(0);
      const composite = new Uint8Array(n + 1);
      let count = 0;
      for (let i = 2; i <= n; i++) {
        if (composite[i]) continue;
        count++;
        for (let j = i * i; j <= n; j += i) composite[j] = 1;
      }
      return lines(count);
    },
  },
  {
    slug: "maximum-subarray-sum",
    title: "Maximum Subarray Sum",
    difficulty: "MEDIUM",
    tags: ["dynamic-programming", "arrays"],
    timeLimitMs: 1000,
    memoryLimitMb: 256,
    statement:
      "You are given an array of `n` integers, some of which may be negative.\n\nChoose a **non-empty** block of consecutive elements with the largest possible sum, and print that sum.",
    inputFormat: "The first line has `n`.\nThe second line has `n` integers.",
    outputFormat: "Print the largest sum of a non-empty contiguous subarray.",
    constraints: "- 1 ≤ n ≤ 2·10^5\n- -10^9 ≤ a[i] ≤ 10^9",
    samples: ["8\n-2 1 -3 4 -1 2 1 -5\n", "3\n-5 -1 -8\n"],
    hidden: (r) => {
      const make = (n: number, lo: number, hi: number) => `${n}\n${r.array(n, lo, hi).join(" ")}\n`;
      return [
        "1\n-1000000000\n",
        "1\n7\n",
        make(10, -10, 10),
        make(1000, -1000, 1000),
        make(200000, -1_000_000_000, 1_000_000_000),
        make(200000, -1_000_000_000, -1),
        `200000\n${Array(200000).fill(1_000_000_000).join(" ")}\n`,
      ];
    },
    solve: (input) => {
      const t = tokens(input).map(Number);
      const n = t[0];
      let best = -Infinity,
        cur = 0;
      for (let i = 1; i <= n; i++) {
        cur = Math.max(t[i], cur + t[i]);
        best = Math.max(best, cur);
      }
      return lines(best);
    },
  },
  {
    slug: "longest-increasing-subsequence",
    title: "Longest Increasing Subsequence",
    difficulty: "MEDIUM",
    tags: ["dynamic-programming", "binary-search"],
    timeLimitMs: 1000,
    memoryLimitMb: 256,
    statement:
      "A **subsequence** is what is left after deleting some (possibly zero) elements of an array without changing the order of the rest.\n\nFind the length of the longest subsequence whose elements are **strictly increasing**.",
    inputFormat: "The first line has `n`.\nThe second line has `n` integers.",
    outputFormat: "Print the length of the longest strictly increasing subsequence.",
    constraints: "- 1 ≤ n ≤ 10^5\n- -10^9 ≤ a[i] ≤ 10^9",
    samples: ["8\n10 9 2 5 3 7 101 18\n", "4\n7 7 7 7\n"],
    hidden: (r) => {
      const make = (n: number, lo: number, hi: number) => `${n}\n${r.array(n, lo, hi).join(" ")}\n`;
      const inc = Array.from({ length: 100000 }, (_, i) => i * 3 - 100000);
      return [
        "1\n5\n",
        "5\n5 4 3 2 1\n",
        make(20, 1, 10),
        make(5000, -1000, 1000),
        make(100000, -1_000_000_000, 1_000_000_000),
        `100000\n${inc.join(" ")}\n`,
        `100000\n${inc.reverse().join(" ")}\n`,
      ];
    },
    solve: (input) => {
      const t = tokens(input).map(Number);
      const n = t[0];
      const tails: number[] = []; // tails[k] = smallest tail of an increasing subsequence of length k+1
      for (let i = 1; i <= n; i++) {
        const x = t[i];
        let lo = 0,
          hi = tails.length;
        while (lo < hi) {
          const mid = (lo + hi) >> 1;
          if (tails[mid] < x) lo = mid + 1;
          else hi = mid;
        }
        tails[lo] = x;
      }
      return lines(tails.length);
    },
  },
  {
    slug: "count-islands",
    title: "Count Islands",
    difficulty: "MEDIUM",
    tags: ["graphs", "bfs", "grid"],
    timeLimitMs: 2000,
    memoryLimitMb: 256,
    statement:
      "A map is drawn as a grid of `n` rows and `m` columns. Each cell is either land `#` or water `.`.\n\nAn **island** is a group of land cells connected up, down, left or right (not diagonally). Count the islands.\n\nOn large maps a recursive search can overflow the stack, so consider an iterative one.",
    inputFormat: "The first line has `n` and `m`.\nEach of the next `n` lines has `m` characters, each `#` or `.`.",
    outputFormat: "Print the number of islands.",
    constraints: "- 1 ≤ n, m ≤ 1000",
    samples: ["4 5\n##..#\n#...#\n..#..\n.....\n", "2 2\n..\n..\n"],
    hidden: (r) => {
      const grid = (n: number, m: number, land: number) =>
        `${n} ${m}\n` + Array.from({ length: n }, () => Array.from({ length: m }, () => (r.next() < land ? "#" : ".")).join("")).join("\n") + "\n";
      const checker = `1000 1000\n` + Array.from({ length: 1000 }, (_, i) => Array.from({ length: 1000 }, (_, j) => ((i + j) % 2 ? "." : "#")).join("")).join("\n") + "\n";
      // A single snake-shaped island that winds through the whole map (deep search).
      const snake = `1000 1000\n` + Array.from({ length: 1000 }, (_, i) => (i % 2 === 0 ? "#".repeat(1000) : i % 4 === 1 ? ".".repeat(999) + "#" : "#" + ".".repeat(999))).join("\n") + "\n";
      return ["1 1\n#\n", "1 1\n.\n", grid(10, 10, 0.4), grid(100, 100, 0.45), grid(1000, 1000, 0.4), grid(1000, 1000, 1), checker, snake];
    },
    solve: (input) => {
      const rows = input.split("\n").map((l) => l.trim()).filter(Boolean);
      const [n, m] = rows[0].split(/\s+/).map(Number);
      const g = rows.slice(1, n + 1).join("");
      const seen = new Uint8Array(n * m);
      const queue = new Int32Array(n * m);
      let islands = 0;
      for (let start = 0; start < n * m; start++) {
        if (g[start] !== "#" || seen[start]) continue;
        islands++;
        let head = 0,
          tail = 0;
        queue[tail++] = start;
        seen[start] = 1;
        while (head < tail) {
          const c = queue[head++];
          const i = Math.floor(c / m),
            j = c % m;
          const nbrs = [i > 0 ? c - m : -1, i < n - 1 ? c + m : -1, j > 0 ? c - 1 : -1, j < m - 1 ? c + 1 : -1];
          for (const d of nbrs) {
            if (d >= 0 && !seen[d] && g[d] === "#") {
              seen[d] = 1;
              queue[tail++] = d;
            }
          }
        }
      }
      return lines(islands);
    },
  },
  {
    slug: "minimum-coins",
    title: "Minimum Coins",
    difficulty: "MEDIUM",
    tags: ["dynamic-programming"],
    timeLimitMs: 1000,
    memoryLimitMb: 256,
    statement:
      "You have coins of `n` different values, and an unlimited number of each.\n\nFind the smallest number of coins that add up to exactly `amount`. If it can't be done, print `-1`.\n\nAlways taking the biggest coin first does not always give the best answer.",
    inputFormat: "The first line has `n` and `amount`.\nThe second line has the `n` coin values.",
    outputFormat: "Print the minimum number of coins, or `-1`.",
    constraints: "- 1 ≤ n ≤ 100\n- 1 ≤ coin value ≤ 10^4\n- 0 ≤ amount ≤ 10^4",
    samples: ["3 11\n1 2 5\n", "1 3\n2\n", "3 6\n1 3 4\n"],
    hidden: (r) => [
      "1 0\n7\n",
      "1 10000\n1\n",
      "2 9999\n2 4\n",
      `5 ${r.int(1000, 10000)}\n${r.array(5, 1, 50).join(" ")}\n`,
      `10 ${r.int(5000, 10000)}\n${r.array(10, 100, 1000).join(" ")}\n`,
      `100 10000\n${r.array(100, 1, 10000).join(" ")}\n`,
      `100 9973\n${r.array(100, 500, 10000).join(" ")}\n`,
    ],
    solve: (input) => {
      const t = tokens(input).map(Number);
      const [n, amount] = t;
      const coins = t.slice(2, 2 + n);
      const dp = new Array<number>(amount + 1).fill(Infinity);
      dp[0] = 0;
      for (let s = 1; s <= amount; s++) for (const c of coins) if (c <= s && dp[s - c] + 1 < dp[s]) dp[s] = dp[s - c] + 1;
      return lines(dp[amount] === Infinity ? -1 : dp[amount]);
    },
  },
  {
    slug: "longest-common-subsequence",
    title: "Longest Common Subsequence",
    difficulty: "MEDIUM",
    tags: ["dynamic-programming", "strings"],
    timeLimitMs: 2000,
    memoryLimitMb: 256,
    statement:
      "Given two strings `s` and `t`, find the length of the longest string that is a **subsequence** of both.\n\n(A subsequence keeps the order of characters but may skip some, so `ace` is a subsequence of `abcde`.)",
    inputFormat: "The first line has `s`.\nThe second line has `t`.",
    outputFormat: "Print the length of their longest common subsequence.",
    constraints: "- 1 ≤ |s|, |t| ≤ 2000\n- Both strings contain only lowercase letters",
    samples: ["abcde\nace\n", "abc\ndef\n"],
    hidden: (r) => {
      const w = r.word(2000);
      return [
        "a\na\n",
        "a\nb\n",
        `${r.word(50, "abc")}\n${r.word(60, "abc")}\n`,
        `${r.word(500)}\n${r.word(500)}\n`,
        `${r.word(2000, "ab")}\n${r.word(2000, "ab")}\n`,
        `${r.word(2000)}\n${r.word(2000)}\n`,
        `${w}\n${w}\n`,
      ];
    },
    solve: (input) => {
      const [s, t] = tokens(input);
      let prev = new Uint16Array(t.length + 1);
      let cur = new Uint16Array(t.length + 1);
      for (let i = 1; i <= s.length; i++) {
        for (let j = 1; j <= t.length; j++) {
          cur[j] = s[i - 1] === t[j - 1] ? prev[j - 1] + 1 : Math.max(prev[j], cur[j - 1]);
        }
        [prev, cur] = [cur, prev];
      }
      return lines(prev[t.length]);
    },
  },

  // ───────────────────────────── HARD ─────────────────────────────
  {
    slug: "huge-fibonacci",
    title: "Huge Fibonacci",
    difficulty: "HARD",
    tags: ["math", "matrix-exponentiation"],
    timeLimitMs: 1000,
    memoryLimitMb: 256,
    statement:
      "The Fibonacci numbers are defined as `F(0) = 0`, `F(1) = 1`, and `F(k) = F(k-1) + F(k-2)`.\n\nPrint `F(n)` modulo `1 000 000 007`.\n\n`n` can be as large as 10^18, so computing the numbers one by one is far too slow.",
    inputFormat: "A single integer `n`.",
    outputFormat: "Print `F(n) mod 1000000007`.",
    constraints: "- 0 ≤ n ≤ 10^18",
    samples: ["10\n", "0\n"],
    hidden: (r) => ["1\n", "2\n", "50\n", "1000000\n", `${r.bigint(10n ** 9n, 10n ** 12n)}\n`, `${r.bigint(10n ** 17n, 10n ** 18n)}\n`, "1000000000000000000\n"],
    solve: (input) => {
      const MOD = 1_000_000_007n;
      type M = [bigint, bigint, bigint, bigint];
      const mul = (a: M, b: M): M => [
        (a[0] * b[0] + a[1] * b[2]) % MOD,
        (a[0] * b[1] + a[1] * b[3]) % MOD,
        (a[2] * b[0] + a[3] * b[2]) % MOD,
        (a[2] * b[1] + a[3] * b[3]) % MOD,
      ];
      let n = BigInt(tokens(input)[0]);
      let result: M = [1n, 0n, 0n, 1n];
      let base: M = [1n, 1n, 1n, 0n];
      while (n > 0n) {
        if (n & 1n) result = mul(result, base);
        base = mul(base, base);
        n >>= 1n;
      }
      return lines(result[1].toString()); // [[F(n+1), F(n)], [F(n), F(n-1)]]
    },
  },
  {
    slug: "shortest-route",
    title: "Shortest Route",
    difficulty: "HARD",
    tags: ["graphs", "shortest-path", "dijkstra"],
    timeLimitMs: 2000,
    memoryLimitMb: 256,
    statement:
      "There are `n` cities numbered `1` to `n` and `m` two-way roads. Each road connects two cities and takes some time to travel.\n\nFind the shortest travel time from city `1` to city `n`. If city `n` can't be reached, print `-1`.\n\nThere may be several roads between the same pair of cities, and roads from a city to itself.",
    inputFormat: "The first line has `n` and `m`.\nEach of the next `m` lines has three integers `u v w`: a road between `u` and `v` that takes `w` time.",
    outputFormat: "Print the shortest travel time from city `1` to city `n`, or `-1`.",
    constraints: "- 2 ≤ n ≤ 10^5\n- 0 ≤ m ≤ 2·10^5\n- 1 ≤ u, v ≤ n\n- 1 ≤ w ≤ 10^9",
    samples: ["4 4\n1 2 1\n2 4 5\n1 3 2\n3 4 1\n", "3 1\n1 2 7\n"],
    hidden: (r) => {
      const random = (n: number, m: number, maxW: number) => {
        const e = Array.from({ length: m }, () => `${r.int(1, n)} ${r.int(1, n)} ${r.int(1, maxW)}`);
        return `${n} ${m}\n${e.join("\n")}${m ? "\n" : ""}`;
      };
      // Long chains: in the first the direct road wins, in the second walking the chain wins.
      const chainN = 100000;
      const chain = Array.from({ length: chainN - 1 }, (_, i) => `${i + 1} ${i + 2} 1000000000`);
      chain.push(`1 ${chainN} 1000000000`);
      const chainSlow = Array.from({ length: chainN - 1 }, (_, i) => `${i + 1} ${i + 2} 1`);
      chainSlow.push(`1 ${chainN} 1000000000`);
      return [
        "2 0\n",
        "2 1\n1 2 1000000000\n",
        "3 3\n1 1 5\n1 2 3\n2 3 4\n",
        random(10, 20, 10),
        random(1000, 3000, 1000),
        random(100000, 200000, 1_000_000_000),
        random(100000, 50000, 100), // sparse: often unreachable
        `${chainN} ${chain.length}\n${chain.join("\n")}\n`,
        `${chainN} ${chainSlow.length}\n${chainSlow.join("\n")}\n`,
      ];
    },
    solve: (input) => {
      const t = tokens(input).map(Number);
      const [n, m] = t;
      const head = new Int32Array(n + 1).fill(-1);
      const next = new Int32Array(2 * m);
      const to = new Int32Array(2 * m);
      const wt = new Float64Array(2 * m);
      let e = 0;
      for (let k = 0; k < m; k++) {
        const u = t[2 + 3 * k],
          v = t[3 + 3 * k],
          w = t[4 + 3 * k];
        to[e] = v; wt[e] = w; next[e] = head[u]; head[u] = e++;
        to[e] = u; wt[e] = w; next[e] = head[v]; head[v] = e++;
      }
      const dist = new Float64Array(n + 1).fill(Infinity);
      // Binary min-heap of (distance, node) pairs.
      const hd: number[] = [],
        hn: number[] = [];
      const push = (d: number, v: number) => {
        let i = hd.length;
        hd.push(d); hn.push(v);
        while (i > 0) {
          const p = (i - 1) >> 1;
          if (hd[p] <= hd[i]) break;
          [hd[p], hd[i]] = [hd[i], hd[p]];
          [hn[p], hn[i]] = [hn[i], hn[p]];
          i = p;
        }
      };
      const pop = () => {
        const d = hd[0], v = hn[0];
        const ld = hd.pop()!, lv = hn.pop()!;
        if (hd.length) {
          hd[0] = ld; hn[0] = lv;
          let i = 0;
          for (;;) {
            const l = 2 * i + 1, rr = l + 1;
            let s = i;
            if (l < hd.length && hd[l] < hd[s]) s = l;
            if (rr < hd.length && hd[rr] < hd[s]) s = rr;
            if (s === i) break;
            [hd[s], hd[i]] = [hd[i], hd[s]];
            [hn[s], hn[i]] = [hn[i], hn[s]];
            i = s;
          }
        }
        return [d, v] as const;
      };
      dist[1] = 0;
      push(0, 1);
      while (hd.length) {
        const [d, u] = pop();
        if (d > dist[u]) continue;
        for (let k = head[u]; k !== -1; k = next[k]) {
          const nd = d + wt[k];
          if (nd < dist[to[k]]) {
            dist[to[k]] = nd;
            push(nd, to[k]);
          }
        }
      }
      return lines(dist[n] === Infinity ? -1 : dist[n]);
    },
  },
  {
    slug: "count-inversions",
    title: "Count Inversions",
    difficulty: "HARD",
    tags: ["divide-and-conquer", "sorting"],
    timeLimitMs: 2000,
    memoryLimitMb: 256,
    statement:
      "An **inversion** in an array is a pair of positions `i < j` where `a[i] > a[j]`. It measures how far the array is from being sorted.\n\nCount the inversions. The answer can exceed 32-bit integers, and checking every pair is too slow for the largest tests.",
    inputFormat: "The first line has `n`.\nThe second line has `n` integers.",
    outputFormat: "Print the number of inversions.",
    constraints: "- 1 ≤ n ≤ 2·10^5\n- 1 ≤ a[i] ≤ 10^9",
    samples: ["5\n2 4 1 3 5\n", "3\n1 1 1\n"],
    hidden: (r) => {
      const make = (n: number, lo: number, hi: number) => `${n}\n${r.array(n, lo, hi).join(" ")}\n`;
      const desc = Array.from({ length: 200000 }, (_, i) => 200000 - i);
      return [
        "1\n42\n",
        "2\n2 1\n",
        make(10, 1, 5),
        make(1000, 1, 1_000_000_000),
        make(200000, 1, 1_000_000_000),
        make(200000, 1, 10),
        `200000\n${desc.join(" ")}\n`,
        `200000\n${desc.reverse().join(" ")}\n`,
      ];
    },
    solve: (input) => {
      const t = tokens(input).map(Number);
      const n = t[0];
      let a = t.slice(1, n + 1);
      let buf = new Array<number>(n);
      let inv = 0;
      // Bottom-up merge sort; when an element from the right half is placed first,
      // it forms an inversion with every remaining element of the left half.
      for (let width = 1; width < n; width *= 2) {
        for (let lo = 0; lo < n; lo += 2 * width) {
          const mid = Math.min(lo + width, n),
            hi = Math.min(lo + 2 * width, n);
          let i = lo, j = mid, k = lo;
          while (i < mid && j < hi) {
            if (a[i] <= a[j]) buf[k++] = a[i++];
            else {
              inv += mid - i;
              buf[k++] = a[j++];
            }
          }
          while (i < mid) buf[k++] = a[i++];
          while (j < hi) buf[k++] = a[j++];
        }
        [a, buf] = [buf, a];
      }
      return lines(inv);
    },
  },
];
