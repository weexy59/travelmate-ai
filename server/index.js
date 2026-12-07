import express from 'express';
import helmet from 'helmet';
import cors from 'cors';
import rateLimit from 'express-rate-limit';
import { z,ZodError } from 'zod';
import { realpathSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { createDb } from './db.js';
import { auth } from './auth.js';
import { travel,admin } from './travel.js';
import { chat } from './chat.js';

export async function createApp(db,{dev=false}={}) {
  const app=express();
  const domain=(process.env.APP_URL || process.env.RENDER_EXTERNAL_URL || (process.env.RAILWAY_PUBLIC_DOMAIN?'https://'+process.env.RAILWAY_PUBLIC_DOMAIN:null))?.replace(/\/$/,'');
  app.disable('x-powered-by');
  if(process.env.TRUST_PROXY) app.set('trust proxy',Number(process.env.TRUST_PROXY));
  app.use(helmet({contentSecurityPolicy:dev?false:{directives:{
    frameSrc:['https://www.openstreetmap.org'],imgSrc:["'self'",'data:','https:'],scriptSrc:["'self'"],connectSrc:["'self'",'https://api.open-meteo.com'],styleSrc:["'self'",'https:','\'unsafe-inline\''],fontSrc:["'self'",'https:','data:'],
    upgradeInsecureRequests:domain?.startsWith('https:')?[]:null
  }},referrerPolicy:{policy:'strict-origin-when-cross-origin'},crossOriginResourcePolicy:{policy:'same-site'}}));
  app.use(cors({origin:(origin,callback)=>callback(null,Boolean(domain&&origin===domain)),credentials:true}));
  app.use('/api/trips',express.json({limit:'4mb'}));
  app.use(express.json({limit:'750kb'}));
  const limiter=(limit,windowMs)=>rateLimit({limit,windowMs,standardHeaders:'draft-8',legacyHeaders:false,message:{error:'Too many requests. Please try again later.'}});
  app.use('/api',limiter(300,60_000));
  app.get('/api/health',async(req,res)=>{await db.query('SELECT 1');res.json({status:'ok'});});
  auth(app,db,limiter(25,15*60_000),domain);
  app.post('/api/feedback',limiter(8,15*60_000),async(req,res)=>{
    const entry=z.object({id:z.uuid(),area:z.enum(['itinerary','assistant']),rating:z.number().int().min(1).max(5),comment:z.string().trim().max(1000)}).parse(req.body);
    await db.query('INSERT INTO product_feedback(id,user_id,area,rating,comment) VALUES($1,$2,$3,$4,$5) ON CONFLICT(id) DO NOTHING',[entry.id,req.user?.id||null,entry.area,entry.rating,entry.comment]);
    res.sendStatus(204);
  });
  travel(app,db);
  chat(app,db,limiter(18,60_000));
  admin(app,db);
  app.use('/api',(req,res)=>res.status(404).json({error:'API endpoint not found'}));
  if(dev) {
    const {createServer}=await import('vite');
    const vite=await createServer({server:{middlewareMode:true,proxy:{}},appType:'spa'});
    app.use(vite.middlewares);
  }else{
    const dist=fileURLToPath(new URL('../dist',import.meta.url));
    app.use(express.static(dist,{maxAge:'1h',index:false}));
    app.use('/assets',(req,res)=>res.sendStatus(404));
    app.get('/{*path}',(req,res)=>res.set('Cache-Control','no-cache').sendFile('index.html',{root:dist}));
  }
  app.use((error,req,res,next)=>{
    if(res.headersSent) return next(error);
    if(error instanceof ZodError) return res.status(400).json({error:error.issues.map(i=>i.path.length?i.path.join('.')+' · '+i.message:i.message).join(', ')});
    const status=error.status||500;
    if(status===500) console.error('Request failed:',error);
    res.status(status).json({error:status===500?'Something went wrong':error.message});
  });
  return app;
}
if(process.argv[1] && realpathSync(process.argv[1])===fileURLToPath(import.meta.url)) {
  if(process.env.NODE_ENV==='production'&&!process.env.DATABASE_URL) throw new Error('DATABASE_URL is required in production');
  const db=await createDb();
  const app=await createApp(db,{dev:process.argv.includes('--dev')});
  const port=Number(process.env.PORT||3000);
  const host=process.env.NODE_ENV==='production'?'0.0.0.0':'127.0.0.1';
  const server=app.listen(port,host,()=>console.log('TravelMate AI listening on port '+port));
  for(const signal of ['SIGINT','SIGTERM']) process.on(signal,()=>server.close(async()=>{await db.close();process.exit(0);}));
}
