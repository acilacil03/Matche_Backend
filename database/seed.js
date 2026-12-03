import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import mysql from 'mysql2/promise';
import dotenv from 'dotenv';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

async function runSeed() {
  const connectionUrl = process.env.DATABASE_URL || process.env.MYSQL_URL;
  const sslEnabled = String(process.env.DB_SSL || '').toLowerCase() === 'true';
  let connectionConfig;
  let targetDatabase = process.env.DB_NAME || 'db_matche';

  if (connectionUrl) {
    const parsed = new URL(connectionUrl);
    targetDatabase = parsed.pathname.replace(/^\//, '') || targetDatabase;
    const sslParam = (
      parsed.searchParams.get('ssl') ||
      parsed.searchParams.get('ssl-mode') ||
      parsed.searchParams.get('sslmode') ||
      ''
    ).toLowerCase();
    const useSsl = sslEnabled || ['true', '1', 'required', 'require', 'strict'].includes(sslParam);

    connectionConfig = {
      host: parsed.hostname,
      port: Number(parsed.port) || 3306,
      user: decodeURIComponent(parsed.username),
      password: decodeURIComponent(parsed.password),
      database: targetDatabase,
      multipleStatements: true,
      ...(useSsl ? { ssl: { rejectUnauthorized: String(process.env.DB_SSL_REJECT_UNAUTHORIZED || '').toLowerCase() === 'true' } } : {}),
    };
  } else {
    const host = process.env.DB_HOST || 'localhost';
    const user = process.env.DB_USER || 'root';
    const password = process.env.DB_PASSWORD ?? '';
    const port = Number(process.env.DB_PORT) || 3306;

    connectionConfig = {
      host,
      port,
      user,
      password,
      multipleStatements: true,
      ...(sslEnabled ? { ssl: { rejectUnauthorized: String(process.env.DB_SSL_REJECT_UNAUTHORIZED || '').toLowerCase() === 'true' } } : {}),
    };
  }

  console.log(`[SEED] Connecting to MySQL on ${connectionConfig.host}:${connectionConfig.port} (db: ${targetDatabase})...`);

  const connection = await mysql.createConnection(connectionConfig);

  try {
    let schemaSql = fs.readFileSync(path.join(__dirname, 'db_matche.sql'), 'utf-8');
    let seedSql = fs.readFileSync(path.join(__dirname, 'seed.sql'), 'utf-8');

    // Managed cloud MySQL often forbids CREATE DATABASE / hardcodes a single DB name
    if (connectionUrl || targetDatabase !== 'db_matche') {
      schemaSql = schemaSql
        .replace(/CREATE DATABASE IF NOT EXISTS[\s\S]*?;/i, '')
        .replace(/USE\s+`?db_matche`?\s*;/gi, '');
      seedSql = seedSql.replace(/USE\s+`?db_matche`?\s*;/gi, '');
    }

    console.log('[SEED] Executing schema db_matche.sql...');
    await connection.query(schemaSql);

    console.log('[SEED] Executing seed.sql...');
    await connection.query(seedSql);

    console.log('✅ Database schema and seed data loaded successfully!');
  } catch (error) {
    console.error('❌ Error executing database seed:', error.code || error.message);
    process.exitCode = 1;
  } finally {
    await connection.end();
  }
}

runSeed();
