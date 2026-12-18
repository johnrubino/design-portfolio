import { useEffect, useState } from 'react';

const STORAGE = 'zee-shared-v1';
const enabled = import.meta.env.VITE_STUDIO_CONNECTED === 'true';

async function post(action:string, data:object={}) {
  const res = await fetch('/api/studio',{method:'POST',headers:{'Content-Type':'application/json'},
    body:JSON.stringify({action,...data}),signal:AbortSignal.timeout(8000)});
  if (!res.ok) throw new Error('Unavailable');
  return res.json();
}

export function useSharing() {
  const [available,setAvailable] = useState(false);
  const [secret,setSecret] = useState('');
  const [active,setActive] = useState(false);
  const [pending,setPending] = useState(false);
  const [notice,setNotice] = useState('');
  useEffect(()=>{
    if (!enabled) return;
    try {setSecret(sessionStorage.getItem(STORAGE) || '');} catch { return; }
    void post('config').then(result=>setAvailable(result.sharing === true)).catch(()=>{});
  },[]);
  async function start(){
    setPending(true);
    try {
      const token = secret || (await post('consent',{version:'v1'})).secret;
      sessionStorage.setItem(STORAGE,token);
      setSecret(token);setActive(true);setNotice('');
    } catch {setNotice('Sharing unavailable. Chat still works.');}
    finally {setPending(false);}
  }
  async function forget(){
    setActive(false);setPending(true);
    try {
      await post('forget',{secret});
      sessionStorage.removeItem(STORAGE);
      setSecret('');setNotice('Shared copy deleted.');
    } catch {setNotice('Deletion failed. Please retry in this tab.');}
    finally {setPending(false);}
  }
  function stop(){setActive(false);setNotice('Sharing paused. Earlier shared messages remain until deleted.');}
  function capture(question:string) {
    if (!active || !secret) return;
    const turn = crypto.randomUUID();
    return (answer:string,outcome:string)=>{
      void post('share',{turn,question,answer,outcome,secret}).catch(()=>{
        setActive(false);setNotice('Could not confirm saving this exchange. Sharing paused.');
      });
    };
  }
  return {available,active,pending,hasCopy:!!secret,notice,start,stop,forget,capture};
}
