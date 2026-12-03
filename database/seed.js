import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import mysql from 'mysql2/promise';
import dotenv from 'dotenv';
import { buildDbConfig } from '../config/db.js';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

async function runSeed() {
  const { config: poolConfig, meta } = buildDbConfig();
  const targetDatabase = poolConfig.database || 'db_matche';
  const usesUrl = ['DATABASE_URL', 'MYSQL_URL', 'MYSQL_PUBLIC_URL'].includes(meta.source);
  const stripDatabaseStatement = usesUrl || targetDatabase !== 'db_matche';

  const connectionConfig = {
    host: poolConfig.host,
    port: poolConfig.port,
    user: poolConfig.user,
    password: poolConfig.password,
    multipleStatements: true,
    ...(stripDatabaseStatement ? { database: targetDatabase } : {}),
    ...(poolConfig.ssl ? { ssl: poolConfig.ssl } : {}),
  };

  console.log(
    `[SEED] Connecting to MySQL on ${connectionConfig.host}:${connectionConfig.port} (db: ${targetDatabase}, source: ${meta.source}, ssl: ${meta.sslEnabled})...`
  );

  const connection = await mysql.createConnection(connectionConfig);

  try {
    let schemaSql = fs.readFileSync(path.join(__dirname, 'db_matche.sql'), 'utf-8');
    let seedSql = fs.readFileSync(path.join(__dirname, 'seed.sql'), 'utf-8');

    // Managed cloud MySQL often forbids CREATE DATABASE / hardcodes a single DB name
    if (stripDatabaseStatement) {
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
