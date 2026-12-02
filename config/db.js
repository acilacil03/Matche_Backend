import mysql from 'mysql2/promise';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
dotenv.config({ path: path.resolve(__dirname, '../.env') });

const pool = mysql.createPool({
  host: process.env.DB_HOST || 'localhost',
  user: process.env.DB_USER || 'root',
  password: process.env.DB_PASSWORD !== undefined ? process.env.DB_PASSWORD : 'masacil',
  database: process.env.DB_NAME || 'db_matche',
  port: Number(process.env.DB_PORT) || 3306,
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0,
  enableKeepAlive: true,
  keepAliveInitialDelay: 10000,
});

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
