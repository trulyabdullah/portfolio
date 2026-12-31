import assert from 'node:assert/strict';
import test from 'node:test';

test('Community controls can suspend writes, all reads, or just the map or wall',async()=>{
  const entry='../worker/index.ts';
  const {route}=await import(entry);
  const origin='http://localhost:8787';
  const settings={
    DB:{prepare:()=>({all:()=>({results:[]})})},ASSETS:{},SITE_ORIGIN:origin,APP_ENV:'local',
    WRITES_ENABLED:'true',COMMUNITY_ENABLED:'true',MAP_ENABLED:'true',PIXELS_ENABLED:'true',
    WRITE_LIMIT:{limit:()=>({success:true})},RATE_SALT:'a'.repeat(32),
    TURNSTILE_SITEKEY:'test',TURNSTILE_SECRET:'test',
  };
  const run=async(feature:string,vars:Record<string,string>,write=false)=>{
    const request=new Request(origin+'/api/'+feature,write?{
      method:'POST',headers:{origin,'Content-Type':'application/json'},
      body:JSON.stringify({consent:true,token:'test'}),
    }:{});
    const response=await route(request,{...settings,...vars},()=>{throw Error('Unexpected verification');});
    return response.status;
  };
  assert.equal(await run('pixels',{PIXELS_ENABLED:'false'}),503);
  assert.equal(await run('map',{PIXELS_ENABLED:'false'}),200);
  assert.equal(await run('map',{MAP_ENABLED:'false'}),503);
  assert.equal(await run('pixels',{COMMUNITY_ENABLED:'false'}),503);
  assert.equal(await run('map',{WRITES_ENABLED:'false'}),200);
  assert.equal(await run('map',{WRITES_ENABLED:'false'},true),503);
  assert.equal(await run('map',{RATE_SALT:''},true),503);
  assert.equal(await run('map',{},true),400); // No trusted country on an ordinary Request.
});
