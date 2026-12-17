import pg from 'pg';
import ca from './supabase-ca.js';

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
    // pg's URL sslmode supersedes the explicit CA options.
    for (const name of ['sslmode','sslrootcert','sslcert','sslkey','ssl']) url.searchParams.delete(name);
    pool = new pg.Pool({ connectionString: url.href, ssl: { ca, rejectUnauthorized:true },
      max: 2, connectionTimeoutMillis: 6000, idleTimeoutMillis: 5000, allowExitOnIdle: true });
    pool.on('error', () => console.warn('Studio database unavailable'));
  }
  return pool;
}
