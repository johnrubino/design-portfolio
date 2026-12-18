import { useEffect, useState, type ReactNode } from 'react';
import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import type { Outcome, Thread } from './sample';
import { readConfirmation } from './signin';

type Chat = Thread & {created:string; note:string; pairs:[string,string,Outcome][]};
export interface Live {
  threads: Thread[];
  notes: Record<number,string>;
  drafts: {id:number;title:string;summary:string}[];
  sharing:boolean;
  save: (action:string, data?:object)=>Promise<{id:number}>;
  logout: ()=>void;
}

async function api(action:string, data:object={}, token?:string) {
  const response = await fetch('/api/studio',{method:'POST',headers:{'Content-Type':'application/json',...(token ? {Authorization:'Bearer '+token} : {})},body:JSON.stringify({...data,action})});
  const result = await response.json();
  if (!response.ok) throw new Error(response.status === 403 ? 'This account does not have Studio access.' : 'Database unavailable. Please try again.');
  return result;
}

export function Connect({children}:{children:(live?:Live)=>ReactNode}) {
  const [client,setClient] = useState<SupabaseClient>();
  const [message,setMessage] = useState('Checking the database…');
  const [live,setLive] = useState<Live>();
  const [busy,setBusy] = useState(false);
  const [sample,setSample] = useState(false);
  const [sent,setSent] = useState(false);
  useEffect(()=>{
    let disposed = false;
    let unsubscribe = () => {};
    api('config').then(config=>{
      if (disposed) return;
      const auth = createClient(config.url,config.key,{auth:{flowType:'pkce',storage:window.localStorage,storageKey:'zee-owner-v1'}});
      setClient(auth);
      const sub = auth.auth.onAuthStateChange((event, session)=>{
        if (!session) { setLive(undefined); setMessage('Sign in with the verified owner email.'); return; }
        if (event === 'TOKEN_REFRESHED') return;
        const save = async (action:string,data?:object) => {
          const token = (await auth.auth.getSession()).data.session?.access_token;
          if (!token) throw new Error('Please sign in again.');
          return api(action,data,token);
        };
        api('list',{},session.access_token).then(result=>{
          if (disposed) return;
          const chats:Chat[] = result.chats;
          setLive({
            threads:chats.map(c=>({
              id:c.id, flagged:c.flagged,reviewed:c.reviewed,
              age: Math.floor((Date.now()-Date.parse(c.created))/86400000),
              topic:'Shared chat', turns:c.pairs.flatMap(([q,a])=>[q,a]),
              outcome:c.pairs.some(p=>p[2]==='Unanswered') ? 'Unanswered' : c.pairs[c.pairs.length-1][2],
            })),
            notes:Object.fromEntries(chats.map(c=>[c.id,c.note])),
            drafts:result.drafts,sharing:result.sharing,save,
            logout:()=>{setLive(undefined);void auth.auth.signOut({scope:'local'});}
          });
        }).catch(e=>{setMessage(e.message);void auth.auth.signOut({scope:'local'});});
      });
      unsubscribe=()=>sub.data.subscription.unsubscribe();
    }).catch(()=>setMessage('Studio could not reach the database. No visitor data is shown.'));
    return ()=>{disposed=true;unsubscribe();};
  },[]);
  if (live) return children(live);
  if (sample) return children();
  return <main style={{maxWidth:580,margin:'8vh auto'}}>
    <div className="brand"><span className="orb"/>Zee Studio</div>
    <section><h2>Owner sign-in</h2><p role="status">{message}</p>
      {client && <form onSubmit={async e=>{
        e.preventDefault();
        const form = new FormData(e.currentTarget);
        const email = String(form.get('email')).trim();
        setBusy(true);
        try {
          if (sent) {
            const result = readConfirmation(String(form.get('code')), location.origin);
            const {error} = result.token
              ? await client.auth.verifyOtp({email,token:result.token,type:'email'})
              : await client.auth.exchangeCodeForSession(result.code!);
            if (error) throw error;
          } else {
            const {error} = await client.auth.signInWithOtp({email,options:{emailRedirectTo:location.origin+'/admin/creature'}});
            if (error) throw error;
            setSent(true);setMessage('Keep this tab open. Use the button in the newest email once, in this browser. A button-only email is normal.');
          }
        } catch (e) {setMessage(e instanceof Error ? e.message : 'Sign-in failed.');}
        finally {setBusy(false);}
      }}>
        <label>Email<input name="email" required type="email" autoComplete="email" readOnly={sent}/></label>
        {sent && <>
          <p>If the page cannot load, look at the address bar. If it contains <b>?code=</b>, paste that address below in this original tab. If it says <b>otp_expired</b>, request a fresh email instead.</p>
          <label>Redirect address or emailed numeric code<input name="code" type="password" required autoComplete="one-time-code"/></label>
        </>}
        <button className="primary" disabled={busy}>{sent ? 'Complete sign-in' : 'Send sign-in email'}</button>
        {sent && <button type="button" disabled={busy} onClick={()=>{setSent(false);setMessage('Check the owner email, then send a new link. Only use the newest email.');}}>Request a fresh email</button>}
      </form>}
      <button onClick={()=>setSample(true)}>Explore sample data</button>
    </section>
  </main>;
}
