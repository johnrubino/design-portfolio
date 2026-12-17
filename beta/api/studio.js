import { createHash, randomBytes } from 'node:crypto';
import { configured, database } from './_lib/studio-db.js';
import { overLimit } from './_lib/rate-limit.js';

const send = (data, status = 200) => Response.json(data, { status, headers: { 'Cache-Control':'private, no-store' } });
const deny = () => send({error:'Access denied'},403);
const invalid = () => send({error:'Invalid request'},400);
const digest = key => createHash('sha256').update(key).digest('hex');
export function redact(value) {
  return value.replace(/\b(?:bearer\s+\S+|(?:password|secret|token|api[_ -]?key)\s*[:=]\s*\S+|(?:gsk_|sk-|ghp_|sb_secret_|eyJ)[\w.-]+)/gi,'[redacted]')
    .replace(/[^\s@]+@[^\s@]+\.[^\s@]+/g,'[email]')
    .replace(/\+?\d(?:[ .()\-]*\d){8,}/g,'[phone]');
}

export async function POST(request) {
  if (!request.headers.get('content-type')?.startsWith('application/json')) return invalid();
  if (!configured()) return send({mode:'sample'},503);
  const url = process.env.SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_PUBLISHABLE_KEY || process.env.SUPABASE_ANON_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  try {
    const raw = await request.text();
    if (raw.length > 16000) return invalid();
    const body = JSON.parse(raw);
    const {action, secret, id} = body;
    const db = database();
    if (action === 'config') {
      const {rows} = await db.query('select sharing from zee.settings');
      return send({mode:'connected',url,key,sharing:rows[0].sharing});
    }
    if (action === 'consent') {
      if (body.version !== 'v1' || await overLimit(request)) return deny();
      const token = randomBytes(32).toString('hex');
      const result = await db.query("insert into zee.chats(digest,consent) select $1,'v1' from zee.settings where sharing returning id",[digest(token)]);
      return result.rowCount ? send({secret:token}) : deny();
    }
    if (action === 'forget' || action === 'share') {
      if (typeof secret !== 'string' || !/^[a-f0-9]{64}$/.test(secret)) return deny();
      if (action === 'forget') {
        await db.query('delete from zee.chats where digest=$1',[digest(secret)]);
        return send({ok:true});
      }
      const {question,answer,outcome,turn} = body;
      if (typeof question !== 'string' || typeof answer !== 'string' || !question.trim() ||
        !['Answered','Unanswered','Saved reply','Interrupted'].includes(outcome) ||
        typeof turn !== 'string' || !/^[a-f0-9-]{36}$/.test(turn)) return invalid();
      const result = await db.query(
        "insert into zee.exchanges(chat,turn,question,reply,outcome) select id,$2,$3,$4,$5 from zee.chats where digest=$1 and created>now()-interval '30 days' and (select sharing from zee.settings) and (select count(*) from zee.exchanges where chat=zee.chats.id)<100 on conflict do nothing",
        [digest(secret),turn,redact(question).slice(0,800),redact(answer).slice(0,4000),outcome]);
      return result.rowCount ? send({ok:true}) : deny();
    }

    const auth = request.headers.get('authorization');
    if (!auth?.startsWith('Bearer ')) return deny();
    const identity = await fetch(url + '/auth/v1/user', {headers:{apikey:key,Authorization:auth},signal:AbortSignal.timeout(6000)});
    if (!identity.ok) return deny();
    const user = await identity.json();
    if (!user.email_confirmed_at || user.email?.toLowerCase() !== 'johnrubinodesign@gmail.com' || user.is_anonymous) return deny();

    if (action === 'list') {
      const [chats, drafts, settings] = await Promise.all([
        db.query("select c.id,c.created,c.note,c.flagged,c.reviewed,json_agg(json_build_array(e.question,e.reply,e.outcome) order by e.created) as pairs from zee.chats c join zee.exchanges e on c.id=e.chat where c.created>now()-interval '30 days' group by c.id order by c.created desc"),
        db.query('select * from zee.drafts order by id desc'),
        db.query('select sharing from zee.settings'),
      ]);
      return send({chats:chats.rows,drafts:drafts.rows,sharing:settings.rows[0].sharing});
    }
    if (action === 'enable' && typeof body.enabled === 'boolean') {
      await db.query('update zee.settings set sharing=$1',[body.enabled]);
    } else if (action === 'draft' && typeof body.title === 'string' && typeof body.summary === 'string') {
      const {rows} = await db.query('insert into zee.drafts(title,summary) values($1,$2) returning id',[body.title.slice(0,80),body.summary.slice(0,400)]);
      return send({id:rows[0].id});
    } else if (!Number.isSafeInteger(id)) return invalid();
    else if (action === 'discard') await db.query('delete from zee.drafts where id=$1',[id]);
    else if (action === 'delete') await db.query('delete from zee.chats where id=$1',[id]);
    else if (action === 'review') {
      const {flagged,reviewed,note} = body;
      if (typeof flagged !== 'boolean' || typeof reviewed !== 'boolean' || typeof note !== 'string') return invalid();
      await db.query('update zee.chats set flagged=$2,reviewed=$3,note=$4 where id=$1',[id,flagged,reviewed,note.slice(0,4000)]);
    } else return invalid();
    return send({ok:true});
  } catch (error) {
    if (error instanceof SyntaxError) return invalid();
    console.warn('Studio unavailable',String(error.code ?? 'unknown').slice(0,30));
    return send({error:'Studio unavailable'},503);
  }
}
