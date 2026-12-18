import {expect,it} from 'vitest';
import {readConfirmation} from './signin';

const origin = 'https://studio.example.com';
it('distinguishes expired links from valid callback addresses',()=>{
  for(const params of ['?error=access_denied&error_code=otp_expired','#error=access_denied&error_code=otp_expired']){
    expect(()=>readConfirmation('http://localhost:3000/'+params,origin)).toThrow(/expired/);
  }
  expect(readConfirmation('http://localhost:3000/?code=example',origin)).toEqual({code:'example'});
  expect(readConfirmation(origin+'/admin/creature?code=example',origin)).toEqual({code:'example'});
  expect(readConfirmation('012345',origin)).toEqual({token:'012345'});
  expect(()=>readConfirmation('https://example.org/?code=example',origin)).toThrow();
});
