import { createHash, randomBytes, randomUUID } from 'node:crypto';
import bcrypt from 'bcryptjs';
import nodemailer from 'nodemailer';
import { z } from 'zod';

export const lang = z.enum(['en','hi','kn']);
export const photo = z.string().max(550000).regex(/^(?:data:image\/(?:jpeg|png|webp);base64,[A-Za-z0-9+/]+=*|)$/);
const password = z.string().min(8).max(72).refine(s=>Buffer.byteLength(s)<=72);
const email = z.email().max(254).transform(s=>s.toLowerCase());
const digest = s => createHash('sha256').update(s).digest('hex');
const secret = () => randomBytes(32).toString('base64url');
const cookie = (req,key) => req.get('cookie')?.split(';').map(c=>c.trim()).find(c=>c.startsWith(key+'='))?.slice(key.length+1);
export function fail(status,message) { throw Object.assign(new Error(message),{status}); }
export const userSelect = 'u.id,u.name,u.email,u.lang,u.phone,u.country,u.photo,u.preferences,u.verified,(a.user_id IS NOT NULL) AS admin';
const profile = z.object({name:z.string().trim().min(2).max(100),lang,phone:z.string().max(30).default(''),country:z.string().max(80).default(''),photo:photo.default(''),preferences:z.string().max(500).default('')});

export function auth(app,db,limit,domain) {
  const origin = domain || 'http://localhost:'+(process.env.PORT||3000);
  const transport = process.env.SMTP_URL ? nodemailer.createTransport(process.env.SMTP_URL) : null;
  const mailReady = Boolean(transport && process.env.MAIL_FROM);
  const google = Boolean(process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET);
  const secure = origin.startsWith('https:');
  const cookieOptions = {httpOnly:true,secure,sameSite:'lax',path:'/'};
  const days = 1000*60*60*24;
  async function signIn(res,id,remember=false) {
    const token = secret();
    const maxAge = remember ? 30*days : days;
    await db.query('INSERT INTO sessions VALUES($1,$2,$3)',[digest(token),id,new Date(Date.now()+maxAge)]);
    res.cookie('tm_session',token,remember?{...cookieOptions,maxAge}:cookieOptions);
  }
  async function send(user,kind) {
    if (!mailReady) return;
    const token = secret();
    await db.query('INSERT INTO auth_tokens VALUES($1,$2,$3,$4)',[digest(token),user.id,kind,new Date(Date.now()+(kind==='verify'?days:days/24))]);
    const url = `${origin}/account/${kind}?token=${token}`;
    await transport.sendMail({from:process.env.MAIL_FROM,to:user.email,subject:kind==='verify'?'Verify your TravelMate account':'Reset your TravelMate password',text:`Open this link to continue: ${url}`});
  }
  app.use('/api',async (req,res,next)=>{
    if (!['GET','HEAD','OPTIONS'].includes(req.method) && req.get('origin') && ![origin,'http://localhost:3000','http://127.0.0.1:3000'].slice(0,secure?1:3).includes(req.get('origin'))) fail(403,'Origin denied');
    const token = cookie(req,'tm_session');
    if (token) req.user=await db.one(`SELECT ${userSelect} FROM sessions s JOIN users u ON s.user_id=u.id LEFT JOIN admins a ON u.id=a.user_id WHERE s.token=$1 AND s.expires>now() AND u.active`,[digest(token)]);
    next();
  });
  app.get('/api/config',(req,res)=>res.json({google,mail:mailReady,ai:Boolean(process.env.OPENAI_API_KEY)}));
  app.get('/api/auth/me',(req,res)=>res.json(req.user||null));
  app.post('/api/auth/register',limit,async(req,res)=>{
    const input=profile.extend({email,password,confirm:z.string()}).refine(v=>v.password===v.confirm,{message:'Passwords do not match'}).parse(req.body);
    const user=await db.one('INSERT INTO users(id,email,password,name,phone,country,lang,photo,preferences) VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9) ON CONFLICT DO NOTHING RETURNING id,email',[randomUUID(),input.email,await bcrypt.hash(input.password,12),input.name,input.phone,input.country,input.lang,input.photo,input.preferences]);
    if(!user) fail(409,'Email already registered');
    if (mailReady) {
      try { await send(user,'verify'); }
      catch { return res.status(201).json({verification:true,deliveryFailed:true}); }
    } else await signIn(res,user.id);
    res.status(201).json({verification:mailReady});
  });
  app.post(['/api/auth/login','/api/admin/login'],limit,async(req,res)=>{
    const input=z.object({email,password,remember:z.boolean().default(false)}).parse(req.body);
    const user=await db.one('SELECT u.*, (a.user_id IS NOT NULL) AS admin FROM users u LEFT JOIN admins a ON u.id=a.user_id WHERE u.email=$1 AND u.active',[input.email]);
    const matches=await bcrypt.compare(input.password,user?.password||'$2b$12$HrQ7GFWGjzqvlkEnUp1UaOI.cuCEw9C7Qzd24TZyxgrOF2nqJ.yH2');
    if(!user?.password||!matches||(req.path.startsWith('/api/admin')&&!user.admin)) fail(401,'Incorrect email or password');
    if(mailReady&&!user.verified) fail(403,'Verify your email before signing in');
    await signIn(res,user.id,input.remember);
    res.json({ok:true});
  });
  app.post('/api/auth/logout',async(req,res)=>{
    const token=cookie(req,'tm_session');
    if(token) await db.query('DELETE FROM sessions WHERE token=$1',[digest(token)]);
    res.clearCookie('tm_session',cookieOptions).json({ok:true});
  });
  app.post(['/api/auth/forgot','/api/auth/resend'],limit,async(req,res)=>{
    if(!mailReady) fail(503,'Email service is not configured');
    const user=await db.one('SELECT id,email,verified FROM users WHERE email=$1 AND active',[email.parse(req.body.email)]);
    const verify=req.path.endsWith('resend');
    if(user&&(!verify||!user.verified)) await send(user,verify?'verify':'reset');
    res.json({ok:true});
  });
  app.post('/api/auth/verify',limit,async(req,res)=>{
    const token=z.string().min(32).max(100).parse(req.body.token);
    const user=await db.one(`WITH t AS (DELETE FROM auth_tokens WHERE token=$1 AND kind='verify' AND expires>now() RETURNING user_id)
      UPDATE users SET verified=true FROM t WHERE id=t.user_id AND active RETURNING id`,[digest(token)]);
    if(!user) fail(400,'The link is invalid or expired');
    await signIn(res,user.id);
    res.json({ok:true});
  });
  app.post('/api/auth/reset',limit,async(req,res)=>{
    const input=z.object({token:z.string().min(32).max(100),password}).parse(req.body);
    const user=await db.one(`WITH t AS (DELETE FROM auth_tokens WHERE token=$1 AND kind='reset' AND expires>now() RETURNING user_id),
      updated AS (UPDATE users SET password=$2 FROM t WHERE id=t.user_id AND active RETURNING id),
      revoked AS (DELETE FROM sessions WHERE user_id IN (SELECT id FROM updated)) SELECT id FROM updated`,[digest(input.token),await bcrypt.hash(input.password,12)]);
    if(!user) fail(400,'The link is invalid or expired');
    res.json({ok:true});
  });
  app.patch('/api/auth/me',requireUser,async(req,res)=>{
    const input=profile.parse({...req.user,...req.body});
    await db.query('UPDATE users SET name=$1,lang=$2,phone=$3,country=$4,photo=$5,preferences=$6 WHERE id=$7',[input.name,input.lang,input.phone,input.country,input.photo,input.preferences,req.user.id]);
    res.json({...req.user,...input});
  });
  app.get('/api/auth/google',limit,(req,res)=>{
    if(!google) fail(503,'Google sign-in is not configured');
    const state=secret();
    res.cookie('tm_oauth',state,{...cookieOptions,maxAge:600000});
    const params=new URLSearchParams({client_id:process.env.GOOGLE_CLIENT_ID,redirect_uri:origin+'/api/auth/google/callback',response_type:'code',scope:'openid email profile',state});
    res.redirect('https://accounts.google.com/o/oauth2/v2/auth?'+params);
  });
  app.get('/api/auth/google/callback',limit,async(req,res)=>{
    const state=cookie(req,'tm_oauth');
    res.clearCookie('tm_oauth',cookieOptions);
    if(!google||!state||state!==req.query.state||typeof req.query.code!=='string') return res.redirect('/login?oauth=failed');
    try {
      const token=await fetch('https://oauth2.googleapis.com/token',{method:'POST',body:new URLSearchParams({code:req.query.code,client_id:process.env.GOOGLE_CLIENT_ID,client_secret:process.env.GOOGLE_CLIENT_SECRET,redirect_uri:origin+'/api/auth/google/callback',grant_type:'authorization_code'}),signal:AbortSignal.timeout(15000)});
      if(!token.ok) throw new Error();
      const {access_token}=await token.json();
      const info=await fetch('https://openidconnect.googleapis.com/v1/userinfo',{headers:{Authorization:'Bearer '+access_token},signal:AbortSignal.timeout(15000)});
      if(!info.ok) throw new Error();
      const account=await info.json();
      if(!account.email_verified) throw new Error();
      const address=email.parse(account.email);
      const user=await db.one(`WITH added AS (INSERT INTO users(id,email,name,lang,verified) VALUES($1,$2,$3,'en',true) ON CONFLICT(email) DO NOTHING RETURNING id)
        SELECT id FROM added UNION ALL SELECT id FROM users WHERE email=$2 AND active AND verified AND NOT EXISTS(SELECT 1 FROM admins WHERE user_id=users.id) LIMIT 1`,[randomUUID(),address,String(account.name||address).slice(0,100)]);
      if(!user) throw new Error();
      await signIn(res,user.id);
      res.redirect('/dashboard');
    } catch { res.redirect('/login?oauth=failed'); }
  });
}
export function requireUser(req,res,next) {
  if(!req.user) fail(401,'Sign in to continue');
  next();
}
export function requireAdmin(req,res,next) {
  if(!req.user?.admin) fail(403,'Admin access required');
  next();
}
