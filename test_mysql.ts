import mysql from 'mysql2/promise';
import 'dotenv/config';

async function test() {
  try {
    const connection = await mysql.createConnection(process.env.DATABASE_URL!);
    console.log("Successfully connected to MySQL/MariaDB!");
    await connection.end();
  } catch (error) {
    console.error("Failed to connect:", error);
  }
}

test();
