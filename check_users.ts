import "dotenv/config";
import { PrismaMariaDb } from "@prisma/adapter-mariadb";
import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

const u = new URL(process.env.DATABASE_URL!);
const config = {
  host: u.hostname,
  port: Number(u.port) || 3306,
  user: u.username || "root",
  password: u.password || "",
  database: u.pathname.replace("/", ""),
};
const adapter = new PrismaMariaDb(config);
const prisma = new PrismaClient({ adapter });

async function main() {
  try {
    const users = await prisma.user.findMany({
      select: {
        id: true,
        username: true,
        email: true,
        status: true,
        deletedAt: true,
        passwordHash: true,
      },
    });
    console.log("Total users:", users.length);
    for (const user of users) {
      const testPass = await bcrypt.compare("password", user.passwordHash);
      console.log(
        `User: ${user.username} | email: ${user.email} | status: ${user.status} | deletedAt: ${user.deletedAt} | password='password' valid: ${testPass}`
      );
    }
  } catch (e: any) {
    console.error("ERROR:", e.message);
  } finally {
    await (prisma as any).$disconnect();
  }
}
main();
