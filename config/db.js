import mysql from 'mysql2/promise';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
dotenv.config({ path: path.resolve(__dirname, '../.env') });

const buildDbConfig = () => {
  const connectionUrl = process.env.DATABASE_URL || process.env.MYSQL_URL;
  const baseOptions = {
    waitForConnections: true,
    connectionLimit: process.env.VERCEL ? 3 : 10,
    queueLimit: 0,
    enableKeepAlive: true,
    keepAliveInitialDelay: 10000,
  };

  let sslEnabled = process.env.DB_SSL === 'true';

  if (connectionUrl) {
    const parsed = new URL(connectionUrl);
    const sslParam = parsed.searchParams.get('ssl') || parsed.searchParams.get('ssl-mode') || '';
    if (sslParam.toLowerCase() === 'true' || sslParam.toLowerCase() === 'required') {
      sslEnabled = true;
    }

    return {
      ...baseOptions,
      host: parsed.hostname,
      port: Number(parsed.port) || 3306,
      user: decodeURIComponent(parsed.username),
      password: decodeURIComponent(parsed.password),
      database: parsed.pathname.replace(/^\//, ''),
      ...(sslEnabled ? { ssl: { rejectUnauthorized: process.env.DB_SSL_REJECT_UNAUTHORIZED === 'true' } } : {}),
    };
  }

  return {
    ...baseOptions,
    host: process.env.DB_HOST || 'localhost',
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD !== undefined ? process.env.DB_PASSWORD : 'masacil',
    database: process.env.DB_NAME || 'db_matche',
    port: Number(process.env.DB_PORT) || 3306,
    ...(sslEnabled ? { ssl: { rejectUnauthorized: process.env.DB_SSL_REJECT_UNAUTHORIZED === 'true' } } : {}),
  };
};

const pool = mysql.createPool(buildDbConfig());

export const testDbConnection = async () => {
  try {
    const connection = await pool.getConnection();
    console.log(` MySQL Connected successfully to database: "${process.env.DB_NAME || 'db_matche'}"`);
    connection.release();
    return true;
  } catch (error) {
    console.error(' MySQL Connection failed:', error.message);
    return false;
  }
};

export default pool;
