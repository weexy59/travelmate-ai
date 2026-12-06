import { mkdir, readFile } from 'node:fs/promises';
import { randomUUID } from 'node:crypto';
import { PGlite } from '@electric-sql/pglite';
import pg from 'pg';
import bcrypt from 'bcryptjs';
import { catalog } from './catalog.js';
export async function createDb({url=process.env.DATABASE_URL, path=process.env.PGLITE_PATH || './.travelmate/postgres'}={}) {
  if (!url && !path.includes('://')) await mkdir(path, {recursive:true});
  const connection = url ? new pg.Pool({connectionString:url, max:10}) : new PGlite(path);
  const query = (sql,args=[]) => connection.query(sql,args);
  const rows = async (sql,args) => (await query(sql,args)).rows;
  const one = async (sql,args) => (await rows(sql,args))[0];
  const schema = await readFile(new URL('./schema.sql',import.meta.url),'utf8');
  if (url) await connection.query(schema);
  else await connection.exec(schema);
  const seed=JSON.stringify(catalog);
  await query("INSERT INTO countries SELECT DISTINCT item->>'country' FROM jsonb_array_elements($1::jsonb) item ON CONFLICT DO NOTHING",[seed]);
  await query("INSERT INTO states SELECT DISTINCT item->>'country',item->>'region' FROM jsonb_array_elements($1::jsonb) item ON CONFLICT DO NOTHING",[seed]);
  await query(`INSERT INTO destinations(id,name,country,region,category,data)
    SELECT item->>'id',item->>'name',item->>'country',item->>'region',item->>'category',item
    FROM jsonb_array_elements($1::jsonb) item ON CONFLICT DO NOTHING`,[seed]);
  for (const [id,city,name,type,price,rating,details] of [
    ['lake-stay','udaipur','Lake Pichola Guesthouse','Homestay',2200,4.4,'Wi-Fi, lake views, breakfast'],
    ['city-hostel','udaipur','Old City Backpackers','Hostel',750,4.1,'Dorm beds, rooftop, luggage storage'],
    ['backwater-resort','alleppey','Backwater Garden Resort','Resort',4500,4.5,'Pool, lake access, restaurant'],
    ['ubud-inn','bali','Ubud Garden Inn','Budget',2400,4.3,'Wi-Fi, garden, breakfast'],
    ['kyoto-ryokan','kyoto','Higashiyama Ryokan','Luxury',8900,4.6,'Tatami rooms, breakfast, bath'],
    ['manali-lodge','manali','Old Manali Mountain Lodge','Budget',1900,4.2,'Wi-Fi, heating, family rooms'],
  ]) await query('INSERT INTO hotels(id,destination_id,name,data) VALUES($1,$2,$3,$4) ON CONFLICT DO NOTHING',[id,city,name,{type,price,rating,details,sample:true}]);
  for (const [id,city,name,type,price,rating,details] of [
    ['mewar-kitchen','udaipur','Mewar Thali Kitchen','Rajasthani',450,4.4,'Dal baati churma, gatte ki sabzi'],
    ['kuttanad-table','alleppey','Kuttanad Table','Kerala',500,4.5,'Karimeen, appam'],
    ['ubud-table','bali','Ubud Market Table','Balinese',400,4.4,'Nasi campur, satay'],
    ['kyoto-tofu','kyoto','Higashiyama Tofu Kitchen','Japanese',1200,4.4,'Yudofu, seasonal pickles'],
    ['manali-cafe','manali','Himalayan Pantry','Himachali',350,4.3,'Siddu, thukpa'],
  ]) await query('INSERT INTO restaurants(id,destination_id,name,data) VALUES($1,$2,$3,$4) ON CONFLICT DO NOTHING',[id,city,name,{type,price,rating,details,sample:true}]);
  if (process.env.ADMIN_EMAIL && process.env.ADMIN_PASSWORD) {
    const password = process.env.ADMIN_PASSWORD;
    if (password.length<12 || Buffer.byteLength(password)>72) throw new Error('ADMIN_PASSWORD must be at least 12 characters and at most 72 bytes');
    const admin = await one("INSERT INTO users(id,email,password,name,lang,verified) VALUES($1,$2,$3,'TravelMate Admin','en',true) ON CONFLICT(email) DO NOTHING RETURNING id",[randomUUID(),process.env.ADMIN_EMAIL.trim().toLowerCase(),await bcrypt.hash(password,12)]);
    if (admin) await query('INSERT INTO admins VALUES($1) ON CONFLICT DO NOTHING',[admin.id]);
  }
  return {query,rows,one,close:()=>url?connection.end():connection.close()};
}
