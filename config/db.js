import mysql from 'mysql2/promise';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
dotenv.config({ path: path.resolve(__dirname, '../.env') });

const parseBooleanEnv = (value) => String(value || '').toLowerCase() === 'true';

const buildDbConfig = () => {
  const connectionUrl = process.env.DATABASE_URL || process.env.MYSQL_URL;
  const baseOptions = {
    waitForConnections: true,
    connectionLimit: process.env.VERCEL ? 3 : 10,
    queueLimit: 0,
    connectTimeout: 10000,
    enableKeepAlive: true,
    keepAliveInitialDelay: 10000,
  };

  let sslEnabled = parseBooleanEnv(process.env.DB_SSL);

  if (connectionUrl) {
    let parsed;
    try {
      parsed = new URL(connectionUrl);
    } catch {
      throw new Error('Format DATABASE_URL tidak valid.');
    }

    const sslParam = (
      parsed.searchParams.get('ssl') ||
      parsed.searchParams.get('ssl-mode') ||
      parsed.searchParams.get('sslmode') ||
      parsed.searchParams.get('sslaccept') ||
      ''
    ).toLowerCase();

    if (['true', '1', 'required', 'require', 'strict'].includes(sslParam)) {
      sslEnabled = true;
    }

    return {
      ...baseOptions,
      host: parsed.hostname,
      port: Number(parsed.port) || 3306,
      user: decodeURIComponent(parsed.username),
      password: decodeURIComponent(parsed.password),
      database: parsed.pathname.replace(/^\//, ''),
      ...(sslEnabled ? { ssl: { rejectUnauthorized: parseBooleanEnv(process.env.DB_SSL_REJECT_UNAUTHORIZED) } } : {}),
    };
  }

  return {
    ...baseOptions,
    host: process.env.DB_HOST || 'localhost',
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD ?? '',
    database: process.env.DB_NAME || 'db_matche',
    port: Number(process.env.DB_PORT) || 3306,
    ...(sslEnabled ? { ssl: { rejectUnauthorized: parseBooleanEnv(process.env.DB_SSL_REJECT_UNAUTHORIZED) } } : {}),
  };
};

const dbConfig = buildDbConfig();

// Reuse connection pool across warm serverless invocations on Vercel
const pool = globalThis.__matcheDbPool || mysql.createPool(dbConfig);
if (process.env.VERCEL) {
  globalThis.__matcheDbPool = pool;
}

export const testDbConnection = async () => {
  try {
    const connection = await pool.getConnection();
    await connection.ping();
    console.log(`MySQL Connected successfully to database: "${dbConfig.database}"`);
    connection.release();
    return true;
  } catch (error) {
    console.error('MySQL Connection failed:', error.code || error.message);
    return false;
  }
};

export default pool;
