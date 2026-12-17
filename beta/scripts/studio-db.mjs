import { database, configured } from '../api/_lib/studio-db.js';

if (configured()) {
  const db = database();
  try {
    await db.query(`
      begin;
      select pg_advisory_xact_lock(7130152);
      create schema if not exists zee;
      revoke all on schema zee from public, anon, authenticated;
      create table if not exists zee.chats (
        id serial primary key, digest text unique not null,
        created timestamptz not null default now(), consent text not null,
        flagged boolean not null default false, reviewed boolean not null default false,
        note text not null default ''
      );
      create table if not exists zee.exchanges (
        chat int references zee.chats on delete cascade, turn uuid not null,
        created timestamptz not null default now(), question text not null,
        reply text not null, outcome text not null, primary key(chat,turn)
      );
      create table if not exists zee.drafts (
        id serial primary key, title text not null, summary text not null
      );
      create table if not exists zee.settings (
        singleton boolean primary key default true check(singleton), sharing boolean not null default false
      );
      insert into zee.settings default values on conflict do nothing;
      alter table zee.chats enable row level security;
      alter table zee.exchanges enable row level security;
      alter table zee.drafts enable row level security;
      alter table zee.settings enable row level security;
      revoke all on all tables in schema zee from public, anon, authenticated;
      create extension if not exists pg_cron;
      select cron.schedule('zee-delete-expired','0 * * * *',
        $$delete from zee.chats where created <= now() - interval '30 days'$$);
      commit;
    `);
    console.log('Zee Studio database ready. Expiry job registered.');
  } catch (error) {
    // Never print connection strings, queries or credentials to build logs.
    console.warn('Studio setup unavailable:', String(error.code ?? 'unknown').slice(0,30));
  } finally {
    await db.end();
  }
} else {
  console.log('Zee Studio skipped outside configured develop Preview.');
}
