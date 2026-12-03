import mysql from 'mysql2/promise';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Muat .env lokal jika tersedia (di Vercel environment variable disuntikkan langsung oleh platform)
dotenv.config({ path: path.resolve(__dirname, '../.env') });

const cleanEnv = (value) => {
  if (value === undefined || value === null) return undefined;
  const trimmed = String(value).trim();
  if (
    (trimmed.startsWith('"') && trimmed.endsWith('"')) ||
    (trimmed.startsWith("'") && trimmed.endsWith("'"))
  ) {
    return trimmed.slice(1, -1).trim();
  }
  return trimmed;
};

const parseBooleanEnv = (value) => {
  const normalized = (cleanEnv(value) || '').toLowerCase();
  return ['true', '1', 'yes', 'required'].includes(normalized);
};

const isExplicitFalseEnv = (value) => {
  const normalized = (cleanEnv(value) || '').toLowerCase();
  return ['false', '0', 'no', 'disabled'].includes(normalized);
};

const CLOUD_SSL_HOST_PATTERNS = [
  'tidbcloud.com',
  'aivencloud.com',
  'psdb.cloud',
  'mysql.database.azure.com',
  'ondigitalocean.com',
  'rds.amazonaws.com',
  'cloudsql',
  'skysql.com',
];

const shouldAutoEnableSsl = (host = '') => {
  const lowerHost = host.toLowerCase();
  return CLOUD_SSL_HOST_PATTERNS.some((pattern) => lowerHost.includes(pattern));
};

const parseUrlSslParam = (rawParam = '') => {
  const trimmed = cleanEnv(rawParam) || '';
  if (!trimmed) return { mode: null, options: {} };

  if (trimmed.startsWith('{')) {
    try {
      const parsed = JSON.parse(trimmed);
      if (parsed && typeof parsed === 'object') {
        return { mode: 'required', options: parsed };
      }
    } catch {
      // Abaikan jika bukan JSON valid
    }
  }

  return { mode: trimmed.toLowerCase(), options: {} };
};

const buildSslOptions = (urlSslOptions = {}) => {
  const caCert = cleanEnv(process.env.DB_SSL_CA);
  const rawReject = cleanEnv(process.env.DB_SSL_REJECT_UNAUTHORIZED);
  let rejectUnauthorized = false;

  if (rawReject !== undefined && rawReject !== '') {
    rejectUnauthorized = parseBooleanEnv(rawReject);
  } else if (typeof urlSslOptions.rejectUnauthorized === 'boolean') {
    rejectUnauthorized = urlSslOptions.rejectUnauthorized;
  } else if (caCert) {
    rejectUnauthorized = true;
  }

  return {
    minVersion: urlSslOptions.minVersion || 'TLSv1.2',
    rejectUnauthorized,
    ...(caCert ? { ca: caCert.replace(/\\n/g, '\n') } : {}),
  };
};

const firstNonEmptyEnv = (...keys) => {
  for (const key of keys) {
    const val = cleanEnv(process.env[key]);
    if (val) return { key, value: val };
  }
  return { key: null, value: undefined };
};

const isRailwayInternalUrl = (rawUrl = '') => rawUrl.toLowerCase().includes('.railway.internal');

export const buildDbConfig = () => {
  const isVercel = Boolean(process.env.VERCEL);

  // Prioritaskan URL publik jika ada URL internal Railway (.railway.internal)
  const urlCandidates = [
    { key: 'MYSQL_PUBLIC_URL', value: cleanEnv(process.env.MYSQL_PUBLIC_URL) },
    { key: 'DATABASE_URL', value: cleanEnv(process.env.DATABASE_URL) },
    { key: 'DB_URL', value: cleanEnv(process.env.DB_URL) },
    { key: 'MYSQL_URI', value: cleanEnv(process.env.MYSQL_URI) },
    { key: 'MYSQL_ADDON_URI', value: cleanEnv(process.env.MYSQL_ADDON_URI) },
    { key: 'MYSQL_URL', value: cleanEnv(process.env.MYSQL_URL) },
  ].filter((c) => Boolean(c.value));

  const pickedUrl =
    urlCandidates.find((c) => !isVercel || !isRailwayInternalUrl(c.value)) || urlCandidates[0] || null;
  const connectionUrl = pickedUrl?.value;
  const urlSource = pickedUrl?.key || 'NONE';

  const baseOptions = {
    waitForConnections: true,
    connectionLimit: isVercel ? 3 : 10,
    maxIdle: isVercel ? 2 : 10,
    idleTimeout: 30000,
    queueLimit: 0,
    connectTimeout: 10000,
    enableKeepAlive: true,
    keepAliveInitialDelay: 10000,
  };

  if (connectionUrl) {
    let parsed;
    try {
      parsed = new URL(connectionUrl);
    } catch {
      return {
        config: {
          ...baseOptions,
          host: 'invalid-url',
          port: 3306,
          user: '',
          password: '',
          database: '',
        },
        meta: {
          source: urlSource,
          isUrl: true,
          host: 'invalid-url',
          port: 3306,
          database: '',
          sslEnabled: false,
          isVercel,
          configErrorCode: 'INVALID_DATABASE_URL',
        },
      };
    }

    const host = parsed.hostname;
    const port = Number(parsed.port) || 3306;
    const database =
      parsed.pathname.replace(/^\//, '') ||
      firstNonEmptyEnv('DB_NAME', 'MYSQLDATABASE', 'MYSQL_DATABASE', 'MYSQL_DB', 'MYSQL_ADDON_DB').value ||
      'db_matche';

    const rawSslParam =
      parsed.searchParams.get('ssl') ||
      parsed.searchParams.get('ssl-mode') ||
      parsed.searchParams.get('sslmode') ||
      parsed.searchParams.get('sslaccept') ||
      '';
    const { mode: sslMode, options: urlSslOptions } = parseUrlSslParam(rawSslParam);

    const sslEnableModes = ['true', '1', 'required', 'require', 'strict', 'verify_ca', 'verify_identity', 'verify-ca', 'verify-full', 'preferred'];
    const sslDisableModes = ['false', '0', 'no', 'disabled', 'disable'];

    let sslEnabled = parseBooleanEnv(process.env.DB_SSL);
    if (!sslEnabled && !isExplicitFalseEnv(process.env.DB_SSL)) {
      if (sslMode && sslEnableModes.includes(sslMode)) {
        sslEnabled = true;
      } else if ((!sslMode || !sslDisableModes.includes(sslMode)) && shouldAutoEnableSsl(host)) {
        sslEnabled = true;
      }
    }

    const isInternalRailway = isVercel && host.toLowerCase().endsWith('.railway.internal');
    const missingVercelConfig = isVercel && (!host || host === 'localhost' || host === '127.0.0.1');

    return {
      config: {
        ...baseOptions,
        host,
        port,
        user: decodeURIComponent(parsed.username),
        password: decodeURIComponent(parsed.password),
        database,
        ...(sslEnabled ? { ssl: buildSslOptions(urlSslOptions) } : {}),
      },
      meta: {
        source: urlSource,
        isUrl: true,
        host,
        port,
        database,
        sslEnabled,
        isVercel,
        configErrorCode: isInternalRailway
          ? 'RAILWAY_INTERNAL_HOST'
          : missingVercelConfig
            ? 'MISSING_VERCEL_DB_ENV'
            : null,
      },
    };
  }

  const hostEntry = firstNonEmptyEnv('DB_HOST', 'MYSQLHOST', 'MYSQL_HOST', 'MYSQL_ADDON_HOST');
  const userEntry = firstNonEmptyEnv('DB_USER', 'MYSQLUSER', 'MYSQL_USER', 'MYSQL_USERNAME', 'MYSQL_ADDON_USER');
  const passEntry = firstNonEmptyEnv('DB_PASSWORD', 'MYSQLPASSWORD', 'MYSQL_PASSWORD', 'MYSQL_PASS', 'MYSQL_ADDON_PASSWORD');
  const nameEntry = firstNonEmptyEnv('DB_NAME', 'MYSQLDATABASE', 'MYSQL_DATABASE', 'MYSQL_DB', 'MYSQL_ADDON_DB');
  const portEntry = firstNonEmptyEnv('DB_PORT', 'MYSQLPORT', 'MYSQL_PORT', 'MYSQL_ADDON_PORT');

  const rawHost = hostEntry.value;
  const host = rawHost || 'localhost';
  const port = Number(portEntry.value) || 3306;
  const user = userEntry.value || 'root';
  const password = passEntry.value ?? '';
  const database = nameEntry.value || 'db_matche';

  let sslEnabled = parseBooleanEnv(process.env.DB_SSL);
  if (!sslEnabled && !isExplicitFalseEnv(process.env.DB_SSL) && shouldAutoEnableSsl(host)) {
    sslEnabled = true;
  }

  const isInternalRailway = isVercel && host.toLowerCase().endsWith('.railway.internal');
  const missingVercelConfig = isVercel && (!rawHost || host === 'localhost' || host === '127.0.0.1');

  return {
    config: {
      ...baseOptions,
      host,
      port,
      user,
      password,
      database,
      ...(sslEnabled ? { ssl: buildSslOptions() } : {}),
    },
    meta: {
      source: hostEntry.key || 'DEFAULT_LOCALHOST',
      isUrl: false,
      host,
      port,
      database,
      sslEnabled,
      isVercel,
      configErrorCode: isInternalRailway
        ? 'RAILWAY_INTERNAL_HOST'
        : missingVercelConfig
          ? 'MISSING_VERCEL_DB_ENV'
          : null,
    },
  };
};

const { config: dbConfig, meta: dbMeta } = buildDbConfig();

// Reuse connection pool across warm serverless invocations on Vercel
const pool = globalThis.__matcheDbPool || mysql.createPool(dbConfig);
if (process.env.VERCEL) {
  globalThis.__matcheDbPool = pool;
}

export const classifyDbError = (error) => {
  if (dbMeta.configErrorCode === 'INVALID_DATABASE_URL') {
    return {
      code: 'INVALID_DATABASE_URL',
      status: 500,
      message: 'Format environment variable DATABASE_URL / MYSQL_URL tidak valid.',
    };
  }

  if (dbMeta.configErrorCode === 'RAILWAY_INTERNAL_HOST') {
    return {
      code: 'RAILWAY_INTERNAL_HOST',
      status: 503,
      message:
        'Host internal Railway (mysql.railway.internal) tidak dapat diakses dari Vercel. Set DATABASE_URL dengan MYSQL_PUBLIC_URL (proxy.rlwy.net) di Vercel Environment Variables lalu Redeploy.',
    };
  }

  if (dbMeta.configErrorCode === 'MISSING_VERCEL_DB_ENV') {
    return {
      code: 'MISSING_VERCEL_DB_ENV',
      status: 503,
      message:
        'Konfigurasi database Vercel belum diatur. Set DATABASE_URL (atau MYSQL_PUBLIC_URL / DB_HOST, DB_PORT, DB_USER, DB_PASSWORD, DB_NAME) ke MySQL Cloud di Vercel Environment Variables lalu Redeploy.',
    };
  }

  const errCode = error?.code || '';
  const errMessage = String(error?.message || '');

  if (errCode === 'ER_SECURE_TRANSPORT_REQUIRED' || errCode === 'HANDSHAKE_NO_SSL_SUPPORT' || errMessage.includes('secure transport')) {
    return {
      code: errCode || 'SSL_REQUIRED',
      status: 503,
      message: 'Provider MySQL mewajibkan koneksi SSL/TLS. Tambahkan DB_SSL=true pada Environment Variables.',
    };
  }

  if ([
    'DEPTH_ZERO_SELF_SIGNED_CERT',
    'SELF_SIGNED_CERT_IN_CHAIN',
    'UNABLE_TO_VERIFY_LEAF_SIGNATURE',
    'CERT_HAS_EXPIRED',
    'ERR_TLS_CERT_ALTNAME_INVALID',
  ].includes(errCode)) {
    return {
      code: errCode,
      status: 503,
      message:
        'Verifikasi sertifikat SSL/TLS database gagal. Pastikan DB_SSL_CA sudah sesuai atau set DB_SSL_REJECT_UNAUTHORIZED=false jika menggunakan self-signed certificate.',
    };
  }

  if (errCode === 'ER_ACCESS_DENIED_ERROR') {
    return {
      code: errCode,
      status: 503,
      message: 'Autentikasi database MySQL ditolak. Periksa DB_USER, DB_PASSWORD, atau DATABASE_URL.',
    };
  }

  if (errCode === 'ER_BAD_DB_ERROR') {
    return {
      code: errCode,
      status: 500,
      message: 'Nama database MySQL tidak ditemukan pada server database.',
    };
  }

  if (errCode === 'ER_NO_SUCH_TABLE') {
    return {
      code: errCode,
      status: 500,
      message: 'Tabel database belum tersedia. Import database/db_matche.sql terlebih dahulu.',
    };
  }

  if ([
    'ECONNREFUSED',
    'ECONNRESET',
    'EPIPE',
    'ETIMEDOUT',
    'ENOTFOUND',
    'EHOSTUNREACH',
    'PROTOCOL_CONNECTION_LOST',
    'PROTOCOL_ENQUEUE_AFTER_FATAL_ERROR',
  ].includes(errCode)) {
    return {
      code: errCode,
      status: 503,
      message:
        'Koneksi ke database MySQL gagal. Periksa konfigurasi DATABASE_URL / DB_HOST / DB_PORT / DB_SSL serta firewall/whitelist IP provider MySQL.',
    };
  }

  return null;
};

export const logDbError = (error, context = 'db') => {
  console.error('[DB Error]', {
    context,
    code: error?.code || dbMeta.configErrorCode || 'UNKNOWN',
    errno: error?.errno ?? null,
    sqlState: error?.sqlState ?? null,
    source: dbMeta.source,
    host: dbMeta.host,
    port: dbMeta.port,
    database: dbMeta.database,
    sslEnabled: dbMeta.sslEnabled,
    isVercel: dbMeta.isVercel,
    message: error?.message || 'Database connection error',
  });
};

export const getDbHealthStatus = async () => {
  if (dbMeta.configErrorCode) {
    const info = classifyDbError(null);
    logDbError({ code: dbMeta.configErrorCode, message: info.message }, 'healthcheck');
    return {
      connected: false,
      code: info.code,
      status: info.status,
      message: info.message,
    };
  }

  try {
    const connection = await pool.getConnection();
    try {
      await connection.query('SELECT 1');
      const [tables] = await connection.query("SHOW TABLES LIKE 'products'");
      if (!tables || tables.length === 0) {
        return {
          connected: false,
          code: 'ER_NO_SUCH_TABLE',
          status: 500,
          message: 'MySQL terhubung, tetapi tabel database belum ada. Jalankan import database/db_matche.sql dan database/seed.sql (atau npm run seed).',
        };
      }
    } finally {
      connection.release();
    }
    return {
      connected: true,
      code: 'OK',
      status: 200,
      message: 'Server dan database MySQL terhubung dengan baik.',
    };
  } catch (error) {
    logDbError(error, 'healthcheck');
    const classified = classifyDbError(error);
    return {
      connected: false,
      code: classified?.code || error?.code || 'DB_CONNECTION_ERROR',
      status: classified?.status || 503,
      message: classified?.message || 'Server berjalan, tetapi koneksi ke database MySQL gagal.',
    };
  }
};

export const testDbConnection = async () => {
  const health = await getDbHealthStatus();
  if (health.connected) {
    console.log(`MySQL Connected successfully to database: "${dbMeta.database}" (source: ${dbMeta.source}, ssl: ${dbMeta.sslEnabled})`);
    return true;
  }
  return false;
};

export default pool;
