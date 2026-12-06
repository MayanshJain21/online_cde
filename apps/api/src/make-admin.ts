// Usage: npm run make-admin -w @oj/api -- <username>
import "./env.js";
import { prisma } from "@oj/db";

const username = process.argv[2];
if (!username) {
  console.error("Usage: npm run make-admin -w @oj/api -- <username>");
  process.exit(1);
}
const user = await prisma.user.update({ where: { username }, data: { role: "ADMIN" } }).catch(() => null);
console.log(user ? `${username} is now an ADMIN (log in again to refresh the cookie)` : `No user named ${username}`);
await prisma.$disconnect();
