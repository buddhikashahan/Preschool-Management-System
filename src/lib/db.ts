import { Pool, QueryResultRow } from 'pg';

const connectionString =
  process.env.DATABASE_URL ||
  'postgresql://buddhika:Bsj%40%282026%29@localhost:5432/prathibha_pms?sslmode=disable';

// Global singleton pattern to prevent multiple connection pools during dev hot-reloads
const globalForDb = globalThis as unknown as {
  pool: Pool | undefined;
};

export const pool =
  globalForDb.pool ??
  new Pool({
    connectionString,
    max: 20,
    idleTimeoutMillis: 30000,
    connectionTimeoutMillis: 5000,
  });

if (process.env.NODE_ENV !== 'production') {
  globalForDb.pool = pool;
}

export async function query<T extends QueryResultRow = any>(
  text: string,
  params?: any[]
) {
  const start = Date.now();
  try {
    const res = await pool.query<T>(text, params);
    const duration = Date.now() - start;
    if (process.env.NODE_ENV === 'development') {
      // Keep dev log concise
      console.log(`[DB Query] executed in ${duration}ms, rows: ${res.rowCount}`);
    }
    return res;
  } catch (error) {
    console.error('[DB Query Error]', error, { text, params });
    throw error;
  }
}
