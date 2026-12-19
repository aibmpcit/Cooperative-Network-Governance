import "dotenv/config";
import * as mariadb from "mariadb";
import { connectionOptions } from "../lib/db-url";

// Creates the database named in DATABASE_URL when it does not exist yet.
async function main() {
  const { database, ...server } = connectionOptions();
  if (!/^\w+$/.test(database)) throw new Error("The database name may only use letters, numbers, and underscores.");
  const conn = await mariadb.createConnection(server);
  await conn.query(`CREATE DATABASE IF NOT EXISTS \`${database}\` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci`);
  await conn.end();
  console.log(`Database "${database}" is ready.`);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
