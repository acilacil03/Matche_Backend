import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import mysql from 'mysql2/promise';
import dotenv from 'dotenv';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

async function runSeed() {
  const host = process.env.DB_HOST || 'localhost';
  const user = process.env.DB_USER || 'root';
  const password = process.env.DB_PASSWORD || '';
  const database = process.env.DB_NAME || 'db_matche';

  console.log(`[SEED] Connecting to MySQL on ${host} as ${user}...`);

  const connection = await mysql.createConnection({
    host,
    user,
    password,
    multipleStatements: true,
  });

  try {
    const schemaSql = fs.readFileSync(path.join(__dirname, 'db_matche.sql'), 'utf-8');
    console.log('[SEED] Executing schema db_matche.sql...');
    await connection.query(schemaSql);

    const seedSql = fs.readFileSync(path.join(__dirname, 'seed.sql'), 'utf-8');
    console.log('[SEED] Executing seed.sql...');
    await connection.query(seedSql);

    console.log('✅ Database schema and seed data loaded successfully!');
  } catch (error) {
    console.error('❌ Error executing database seed:', error.message);
    process.exitCode = 1;
  } finally {
    await connection.end();
  }
}

runSeed();
