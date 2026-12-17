import { it, expect, vi, afterEach } from 'vitest';
import { POST, redact } from '../studio.js';
const query = vi.hoisted(()=>vi.fn());
vi.mock('./studio-db.js',()=>({configured:()=>true,database:()=>({query})}));
afterEach(()=>{vi.unstubAllGlobals();vi.clearAllMocks();});
const call = (action,token='',extra={})=>POST(new Request('https://example.com/api/studio',{
  method:'POST',headers:{'Content-Type':'application/json', Authorization:token},body:JSON.stringify({action,...extra}),
}));
it('rejects anonymous, unverified and non-owner requests before querying',async()=>{
  expect((await call('list')).status).toBe(403);
  for(const identity of [{email:'johnrubinodesign@gmail.com'},{email:'other@example.org',email_confirmed_at:'today'}]){
    vi.stubGlobal('fetch',vi.fn(async()=>Response.json(identity)));
    for (const action of ['list','review','draft','delete','enable']) expect((await call(action,'Bearer test')).status).toBe(403);
  }
  expect(query).not.toHaveBeenCalled();
});
it('loads private records only for the verified owner',async()=>{
  vi.stubGlobal('fetch',vi.fn(async()=>Response.json({email:'johnrubinodesign@gmail.com',email_confirmed_at:'today'})));
  query.mockResolvedValue({rows:[{sharing:false}]});
  expect((await call('list','Bearer test')).status).toBe(200);
  expect(query).toHaveBeenCalledTimes(3);
});
it('redacts contact details and common credentials',()=>{
  expect(redact('user@example.org +1 212-555-0123 password: abc123')).toBe('[email] [phone] [redacted]');
});
it('does not persist arbitrary messages without a consent secret',async()=>{
  expect((await call('share')).status).toBe(403);
  expect(query).not.toHaveBeenCalled();
});
