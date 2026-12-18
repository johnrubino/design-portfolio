import {test,expect} from '@playwright/test';

// Only run against the connected preview build, with all network calls stubbed.
test('only new opted-in turns reach Studio and deletion uses the tab secret',async({page})=>{
  test.skip(process.env.VERCEL_ENV !== 'preview' || process.env.VERCEL_GIT_COMMIT_REF !== 'develop');
  await page.emulateMedia({reducedMotion:'reduce'});
  const calls:Record<string,string>[]=[];
  await page.route('**/api/studio',route=>{
    const payload=route.request().postDataJSON();
    calls.push(payload);
    return route.fulfill({json:payload.action==='config'?{sharing:true}:payload.action==='consent'?{secret:'testsecret'}:{ok:true}});
  });
  await page.route('**/api/creature',route=>route.fulfill({contentType:'text/plain',body:'A test reply.'}));
  await page.goto('/sandbox');
  const ask = async (q:string)=>{
    const input=page.locator('.ask-row input');
    await input.fill(q);await input.press('Enter');
    await expect(page.locator('.bubble-creature').last()).toContainText('A test reply.');
    await expect(page.getByRole('button',{name:'Send',exact:true})).toBeVisible();
  };
  await ask('earlier');
  expect(calls.some(c=>c.action==='share')).toBe(false);
  await page.getByText('Chat privacy · Sharing off').click();
  await page.getByText('Share new exchanges with John').click();
  await expect(page.getByText('Stop sharing')).toBeVisible();
  await ask('later');
  await expect.poll(()=>calls.filter(c=>c.action==='share').length).toBe(1);
  expect(JSON.stringify(calls)).not.toContain('earlier');
  await page.getByText('Delete shared copy').click();
  await expect(page.getByText('Shared copy deleted.')).toBeVisible();
  expect(calls.at(-1)).toEqual({action:'forget',secret:'testsecret'});
});
