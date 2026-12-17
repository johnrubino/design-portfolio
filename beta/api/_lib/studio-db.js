import pg from 'pg';

const env = process.env;
export function configured() {
  return env.VERCEL_ENV === 'preview' && env.VERCEL_GIT_COMMIT_REF === 'develop'
    && !!env.POSTGRES_URL && !!(env.SUPABASE_URL || env.NEXT_PUBLIC_SUPABASE_URL)
    && !!(env.SUPABASE_PUBLISHABLE_KEY || env.SUPABASE_ANON_KEY || env.NEXT_PUBLIC_SUPABASE_ANON_KEY);
}

let pool;
export function database() {
  if (!configured()) throw new Error('Studio not configured');
  if (!pool) {
    const url = new URL(env.POSTGRES_URL);
    url.searchParams.set('sslmode','verify-full');
    pool = new pg.Pool({ connectionString: url.href, max: 2, connectionTimeoutMillis: 6000, idleTimeoutMillis: 5000, allowExitOnIdle: true });
    pool.on('error', () => console.warn('Studio database unavailable'));
  }
  return pool;
}
