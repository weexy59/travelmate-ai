import { randomUUID } from 'node:crypto';
import { z } from 'zod';
import { createPlan } from './travel.js';
import { requireUser,fail,lang } from './auth.js';
const chatId=z.uuid();
const languages={en:'English',hi:'Hindi in Devanagari',kn:'Kannada'};
async function* deltas(stream) {
  const decoder=new TextDecoder();
  let buffer='';
  for await (const chunk of stream) {
    buffer+=decoder.decode(chunk,{stream:true});
    let index;
    while((index=buffer.indexOf('\n'))>=0) {
      const line=buffer.slice(0,index).trim();
      buffer=buffer.slice(index+1);
      if(!line.startsWith('data:')) continue;
      const content=line.slice(5).trim();
      if(content==='[DONE]') return;
      const data=JSON.parse(content);
      if(data.error) throw new Error('Provider error');
      const part=data.choices?.[0]?.delta?.content;
      if(part) yield part;
    }
  }
  throw new Error('Provider stream ended early');
}
const question=z.object({message:z.string().trim().min(1).max(4000),language:lang});
async function guideReply(db,message,language){
  const all=(await db.rows('SELECT data FROM destinations WHERE active')).map(row=>row.data);
  const normalized=message.toLowerCase().normalize('NFKC');
  const aliases={'new-delhi':['delhi','दिल्ली','ದೆಹಲಿ'],manali:['मनाली','ಮನಾಲಿ']};
  const mentions=(name)=>new RegExp('(?:^|[^\\p{L}\\p{N}])'+name.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')+'(?:$|[^\\p{L}\\p{N}])','u').test(normalized);
  const place=all.slice().sort((a,b)=>b.name.length-a.name.length).find(p=>[p.name.toLowerCase(),...(aliases[p.id]||[])].some(mentions));
  const region=all.filter(p=>mentions(p.region.toLowerCase()));
  const local=(en,hi,kn)=>({en,hi,kn})[language];
  if(!place){
    const suggestions=(region.length?region:all.sort((a,b)=>b.popularity-a.popularity)).slice(0,5).map(p=>p.name).join(', ');
    return local('Which destination should I plan for? Try: “3 days in New Delhi”.','किस शहर के लिए योजना चाहिए? उदाहरण: “दिल्ली में 3 दिन”।','ಯಾವ ಊರಿಗೆ ಯೋಜನೆ ಬೇಕು? ಉದಾಹರಣೆ: “ದೆಹಲಿಯಲ್ಲಿ 3 ದಿನ”.')+'\n'+suggestions;
  }
  const days=Math.min(14,Math.max(1,Number(normalized.match(/(\d+)\s*(?:days?|दिन|ದಿನ)/)?.[1]||3)));
  const budget=Number((normalized.match(/(?:₹|inr\s*)\s*([\d,]+)/)?.[1]||'0').replaceAll(',',''));
  const start=new Date();
  const departure=start.toISOString().slice(0,10);
  start.setUTCDate(start.getUTCDate()+days-1);
  const plan=createPlan({origin:place.name,departure,returnDate:start.toISOString().slice(0,10),lang:language,adults:1,children:0,budget,style:'Balanced',stay:'Hotel',transport:local('Local transit','स्थानीय परिवहन','ಸ್ಥಳೀಯ ಸಾರಿಗೆ'),preferences:'',food:''},place);
  const best=local('Best months','यात्रा के लिए अच्छे महीने','ಸೂಕ್ತ ತಿಂಗಳುಗಳು');
  const approx=local('Estimated local costs for one traveler, including lodging','ठहरने समेत एक यात्री का अनुमानित स्थानीय खर्च','ವಸತಿ ಸೇರಿ ಒಬ್ಬ ಪ್ರಯಾಣಿಕರ ಅಂದಾಜು ಸ್ಥಳೀಯ ವೆಚ್ಚ');
  return [plan.title,best+': '+place.months,...plan.days.map((day,i)=>local('Day','दिन','ದಿನ')+' '+(i+1)+' · '+day.activities.filter(a=>a.cost>0&&a.transport!=='—').map(a=>a.name).join(' → ')),approx+': ₹'+plan.total.toLocaleString('en-IN'),local('Check opening hours and fares before you go.','जाने से पहले खुलने का समय और किराया जाँचें।','ಹೊರಡುವ ಮೊದಲು ತೆರೆಯುವ ಸಮಯ ಮತ್ತು ದರಗಳನ್ನು ಪರಿಶೀಲಿಸಿ.')].join('\n');
}
export function chat(app,db,limit) {
  app.post('/api/travel-guide',limit,async(req,res)=>{const {message,language}=question.parse(req.body);res.json({answer:await guideReply(db,message,language)});});
  app.use('/api/chats',requireUser);
  app.get('/api/chats',async(req,res)=>{
    res.json(await db.rows('SELECT id,title,updated_at FROM chat_sessions WHERE user_id=$1 ORDER BY updated_at DESC LIMIT 200',[req.user.id]));
  });
  app.post('/api/chats',async(req,res)=>{
    const id=randomUUID();
    await db.query('INSERT INTO chat_sessions(id,user_id,title) VALUES($1,$2,$3)',[id,req.user.id,z.string().trim().min(1).max(80).parse(req.body.title)]);
    res.status(201).json({id});
  });
  app.get('/api/chats/:id',async(req,res)=>{
    const args=[chatId.parse(req.params.id),req.user.id];
    const session=await db.one('SELECT id,title,updated_at FROM chat_sessions WHERE id=$1 AND user_id=$2',args);
    if(!session) fail(404,'Chat not found');
    res.json({...session,messages:await db.rows('SELECT id,role,content FROM (SELECT id,role,content FROM chat_messages WHERE session_id=$1 AND user_id=$2 ORDER BY id DESC LIMIT 250) m ORDER BY id',args)});
  });
  app.patch('/api/chats/:id',async(req,res)=>{
    const title=z.string().trim().min(1).max(80).parse(req.body.title);
    const session=await db.one('UPDATE chat_sessions SET title=$3 WHERE id=$1 AND user_id=$2 RETURNING id',[chatId.parse(req.params.id),req.user.id,title]);
    if(!session) fail(404,'Chat not found');
    res.sendStatus(204);
  });
  app.delete('/api/chats/:id',async(req,res)=>{
    await db.query('DELETE FROM chat_sessions WHERE id=$1 AND user_id=$2',[chatId.parse(req.params.id),req.user.id]);
    res.sendStatus(204);
  });
  app.post('/api/chats/:id/messages',limit,async(req,res)=>{
    const {message,language}=question.parse(req.body);
    const args=[chatId.parse(req.params.id),req.user.id];

    const lock=await db.one(`UPDATE chat_sessions SET working_until=now()+interval '2 minutes',updated_at=now()
      WHERE id=$1 AND user_id=$2 AND (working_until IS NULL OR working_until<now()) RETURNING id`,args);
    if(!lock) fail(409,'This conversation is unavailable or already generating a reply');
    const send=(type,content)=>{if(!res.destroyed) res.write(JSON.stringify({type,content})+'\n');};
    let answer='';
    try {
      await db.query("INSERT INTO chat_messages(session_id,user_id,role,content) VALUES($1,$2,'user',$3)",[...args,message]);
      const history=await db.rows('SELECT role,content FROM (SELECT id,role,content FROM chat_messages WHERE session_id=$1 AND user_id=$2 ORDER BY id DESC LIMIT 20) m ORDER BY id',args);
      const reply=process.env.OPENAI_API_KEY?await fetch('https://api.openai.com/v1/chat/completions',{
        method:'POST',headers:{Authorization:'Bearer '+process.env.OPENAI_API_KEY,'Content-Type':'application/json'},signal:AbortSignal.timeout(90000),
        body:JSON.stringify({model:process.env.OPENAI_MODEL||'gpt-4.1-mini',stream:true,max_completion_tokens:1300,messages:[
          {role:'system',content:`You are TravelMate AI, a practical travel planner. Respond in ${languages[language]}. Use previous messages for context. Ask focused questions if information is missing. Give realistic approximate budgets in INR, alternatives, and useful day-by-day suggestions. Clearly distinguish estimates from verified prices or availability. Never claim to book, verify live conditions or browse. Keep it concise and use plain text and simple lists.`},...history
        ]})
      }).catch(()=>null):null;
      res.set({'Content-Type':'application/x-ndjson; charset=utf-8','Cache-Control':'no-cache, no-transform','X-Accel-Buffering':'no'});
      res.flushHeaders();
      if(reply?.ok&&reply.body){
        try { for await(const part of deltas(reply.body)) { answer+=part;send('delta',part); } }
        catch(error){if(answer) throw error;}
      }
      if(!answer.trim()){answer=await guideReply(db,message,language);send('delta',answer);}
      if(!answer.trim()) throw new Error('Empty AI response');
      await db.query("INSERT INTO chat_messages(session_id,user_id,role,content) VALUES($1,$2,'assistant',$3)",[...args,answer]);
      send('done','');res.end();
    }catch(error) {
      if(!res.headersSent) fail(error.status||502,'AI service did not respond. Please try again.');
      send('error','The reply was interrupted. Please try again.');res.end();
    }finally {
      await db.query('UPDATE chat_sessions SET working_until=NULL,updated_at=now() WHERE id=$1 AND user_id=$2',args);
    }
  });
}
