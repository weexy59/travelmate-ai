import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp,rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { once } from 'node:events';
import { createDb } from '../server/db.js';
import { createApp } from '../server/index.js';

test('travel account, multilingual planning, chat and data persistence',async(t)=>{
  const directory=await mkdtemp(join(tmpdir(),'travelmate-test-'));
  const path=join(directory,'.travelmate','postgres');
  let db,server,base,cookie='';
  const nativeFetch=globalThis.fetch;
  const original={key:process.env.OPENAI_API_KEY,mail:process.env.SMTP_URL,admin:process.env.ADMIN_EMAIL,password:process.env.ADMIN_PASSWORD};
  process.env.OPENAI_API_KEY='test-provider-key';
  delete process.env.SMTP_URL;
  process.env.ADMIN_EMAIL='admin@travelmate.example';
  process.env.ADMIN_PASSWORD='Admin-journey123!';
  let providerCalls=0;
  globalThis.fetch=async(url,options)=>{
    if(url!=='https://api.openai.com/v1/chat/completions') return nativeFetch(url,options);
    providerCalls++;
    assert.equal(options.headers.Authorization,'Bearer test-provider-key');
    const incoming=JSON.parse(options.body);
    assert.equal(incoming.stream,true);
    if(providerCalls===1) assert.match(incoming.messages[0].content,/Kannada/);
    if(providerCalls===2) assert.ok(incoming.messages.some(m=>m.role==='assistant'&&m.content==='ಉದಯಪುರಕ್ಕೆ ಸ್ವಾಗತ!'));
    const lines=['ಉದಯಪುರಕ್ಕೆ ','ಸ್ವಾಗತ!'].map(content=>'data: '+JSON.stringify({choices:[{delta:{content}}]})+'\n\n').join('');
    return new Response(lines+'data: [DONE]\n\n');
  };
  async function start(){
    db=await createDb({path,url:null});
    server=(await createApp(db)).listen(0,'127.0.0.1');
    await once(server,'listening');
    base='http://127.0.0.1:'+server.address().port+'/api';
  }
  async function stop(){
    if(server) await new Promise(resolve=>server.close(resolve));
    if(db) await db.close();
    server=db=null;
  }
  t.after(async()=>{
    globalThis.fetch=nativeFetch;
    for(const [key,value] of Object.entries({OPENAI_API_KEY:original.key,SMTP_URL:original.mail,ADMIN_EMAIL:original.admin,ADMIN_PASSWORD:original.password})){
      if(value===undefined)delete process.env[key];else process.env[key]=value;
    }
    await stop();
    await rm(directory,{recursive:true,force:true});
  });
  async function call(route,{method='GET',body,status=200,as}={}){
    const response=await nativeFetch(base+route,{method,headers:{...(body===undefined?{}:{'Content-Type':'application/json'}),Cookie:as??cookie},body:body===undefined?undefined:JSON.stringify(body)});
    assert.equal(response.status,status,route+': '+(response.status===status?'':await response.clone().text()));
    const token=response.headers.get('set-cookie');
    if(token&&as===undefined)cookie=token.split(';')[0];
    if(response.headers.get('Content-Type')?.includes('application/json')) return response.json();
    return response.text();
  }
  await start();
  assert.deepEqual(await call('/health'),{status:'ok'});
  const guide=await call('/travel-guide',{method:'POST',body:{message:'3 days in Delhi',language:'en'},as:''});
  assert.match(guide.answer,/Humayun/);
  assert.match(guide.answer,/Chandni Chowk/);
  assert.equal(guide.answer.match(/Lodhi Garden/g)?.length,1);
  const destinations=await call('/destinations?limit=100');
  assert.equal(destinations.total,82);
  assert.equal(new Set(destinations.items.filter(x=>x.country==='India').map(x=>x.region)).size,36);
  assert.equal(destinations.countries.length,19);
  const account={name:'Asha Test',email:'asha@travelmate.example',password:'Trip-test-123!',confirm:'Trip-test-123!',lang:'en'};
  await call('/auth/register',{method:'POST',body:account,status:201});
  await call('/auth/logout',{method:'POST'});
  assert.equal(await call('/auth/me'),null);
  await call('/auth/login',{method:'POST',body:{email:account.email,password:account.password,remember:true}});
  const firstSession=cookie;
  const profile=await call('/auth/me',{method:'PATCH',body:{lang:'kn',preferences:'Heritage and food'}});
  assert.equal(profile.lang,'kn');
  await call('/destinations/udaipur');
  await call('/favorites/udaipur',{method:'PUT',status:204});
  const plan=await call('/planner',{method:'POST',body:{origin:'Jaipur',destination:'udaipur',departure:'2027-02-01',returnDate:'2027-03-02',adults:2,children:0,budget:17000,transport:'Car',stay:'Hotel',food:'',style:'Balanced',preferences:'Heritage',lang:'kn'}});
  assert.equal(plan.days.length,30);
  assert.match(plan.days[0].activities[0].period,/ಬೆಳಗ್ಗೆ/);
  const trip=await call('/trips',{method:'POST',body:plan,status:201});
  await call('/trips/'+trip.id,{status:404,as:''});
  await call('/trips/'+trip.id,{method:'PATCH',body:{public:true}});
  const shared=await call('/trips/'+trip.id,{as:''});assert.equal(shared.public,true);
  const chat=await call('/chats',{method:'POST',body:{title:'Udaipur plans'},status:201});
  const stream=await call('/chats/'+chat.id+'/messages',{method:'POST',body:{message:'Plan three days',language:'kn'}});
  assert.equal(stream.trim().split('\n').map(JSON.parse).at(-1).type,'done');
  const conversation=await call('/chats/'+chat.id);
  assert.deepEqual(conversation.messages.map(m=>m.content),['Plan three days','ಉದಯಪುರಕ್ಕೆ ಸ್ವಾಗತ!']);
  await call('/chats/'+chat.id,{method:'PATCH',body:{title:'Weekend in Udaipur'},status:204});
  await call('/chats/'+chat.id+'/messages',{method:'POST',body:{message:'What about local food?',language:'kn'}});
  assert.equal(providerCalls,2);
  await call('/destinations/udaipur/reviews',{method:'PUT',body:{rating:5,body:'Lovely lakeside walk.'},status:202});
  assert.deepEqual(await call('/destinations/udaipur/reviews',{as:''}),[]);
  await call('/notifications',{method:'POST',body:{body:'Bring walking shoes',due:'2027-01-31T10:00:00Z'},status:201});
  await call('/api-missing',{status:404});
  await call('/admin',{status:403});
  await call('/auth/register',{method:'POST',body:{...account,name:'Second Traveller',email:'second@travelmate.example'},status:201});
  const secondSession=cookie;
  await call('/chats/'+chat.id,{status:404});
  await call('/trips/'+trip.id+'/members',{method:'POST',body:{email:'second@travelmate.example'},as:firstSession});
  await call('/trips/'+trip.id,{method:'PATCH',body:{data:{...plan,title:'Group trip'}},as:secondSession});
  await call('/admin/login',{method:'POST',body:{email:process.env.ADMIN_EMAIL,password:process.env.ADMIN_PASSWORD}});
  const admin=await call('/admin');assert.equal(admin.stats.trips,1);
  await call('/admin/reviews/'+admin.reviews[0].id,{method:'PATCH',body:{status:'published'},status:204});
  assert.equal((await call('/destinations/udaipur/reviews',{as:''}))[0].rating,5);
  await call('/auth/logout',{method:'POST',as:firstSession});
  assert.equal(await call('/auth/me',{as:firstSession}),null);
  await stop();
  await start();
  await call('/auth/login',{method:'POST',body:{email:account.email,password:account.password}});
  assert.equal((await call('/auth/me')).lang,'kn');
  const dash=await call('/dashboard');
  assert.equal(dash.trips[0].title,'Group trip');
  assert.equal(dash.favorites[0].id,'udaipur');
  assert.equal(dash.explored,1);
  assert.equal(dash.notifications[0].body,'Bring walking shoes');
  assert.equal(dash.chats[0].title,'Weekend in Udaipur');
  assert.equal((await call('/chats/'+chat.id)).messages.length,4);
  await call('/chats/'+chat.id,{method:'DELETE',status:204});
  await call('/chats/'+chat.id,{status:404});
});
