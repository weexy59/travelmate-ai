import { randomUUID } from 'node:crypto';
import { z } from 'zod';
import { requireUser,requireAdmin,fail,photo,lang } from './auth.js';
import { categories,slug } from './catalog.js';
const id=z.uuid();
const placeId=z.string().regex(/^[a-z0-9-]{1,100}$/);
const text=(max=200)=>z.string().trim().min(1).max(max);
const date=z.iso.date();
const indexDay=s=>Date.parse(s)/86400000;
const daysBetween=(start,end)=>indexDay(end)-indexDay(start)+1;
const maxTripDays=3660;
const plan=z.object({
  origin:text(100),destination:placeId,departure:date,returnDate:date,
  adults:z.number().int().min(1).max(40),children:z.number().int().min(0).max(30),budget:z.number().int().min(0).max(100000000),
  transport:text(32),stay:text(32),food:z.string().trim().max(100),style:text(40),preferences:z.string().max(500),lang
}).refine(p=>daysBetween(p.departure,p.returnDate)>0,{message:'Return date must be on or after departure'}).refine(p=>daysBetween(p.departure,p.returnDate)<=maxTripDays,{message:'Choose a date range of 3,660 days or fewer'});
const activity=z.object({period:text(30),name:text(280),duration:text(80),transport:text(80),cost:z.number().finite().min(0).max(1e7),distance:z.number().finite().min(0).max(1000).nullable()});
const itinerary=z.object({title:text(180),departure:date,returnDate:date,destination:placeId,budget:z.number().min(0).max(1e8),total:z.number().min(0).max(1e8),travelers:z.number().int().min(1).max(70),packing:z.array(text(100)).max(30),days:z.array(z.object({date,activities:z.array(activity).max(16)})).min(1).max(maxTripDays),expenses:z.array(z.object({name:text(120),cost:z.number().min(0).max(1e7)})).max(100).default([])});
const labels={
 en:{morning:'Morning',afternoon:'Afternoon',evening:'Evening',arrival:'Arrive and check in',walk:'Walk around',meal:'Try',later:'Explore at your own pace',packing:['Photo ID','Reusable water bottle','Phone charger','Comfortable shoes','Weather-appropriate layers']},
 hi:{morning:'सुबह',afternoon:'दोपहर',evening:'शाम',arrival:'पहुँचें और चेक-इन करें',walk:'आसपास टहलें',meal:'स्थानीय स्वाद चखें',later:'अपनी गति से घूमें',packing:['पहचान पत्र','पानी की बोतल','फोन चार्जर','आरामदायक जूते','मौसम के अनुसार कपड़े']},
 kn:{morning:'ಬೆಳಗ್ಗೆ',afternoon:'ಮಧ್ಯಾಹ್ನ',evening:'ಸಂಜೆ',arrival:'ತಲುಪಿ ಮತ್ತು ಚೆಕ್-ಇನ್ ಮಾಡಿ',walk:'ಸುತ್ತಾಡಿ',meal:'ಸ್ಥಳೀಯ ರುಚಿ ನೋಡಿ',later:'ನಿಮ್ಮ ವೇಗದಲ್ಲಿ ಸುತ್ತಾಡಿ',packing:['ಗುರುತಿನ ಚೀಟಿ','ನೀರಿನ ಬಾಟಲಿ','ಫೋನ್ ಚಾರ್ಜರ್','ಆರಾಮದಾಯಕ ಶೂಗಳು','ಹವಾಮಾನಕ್ಕೆ ತಕ್ಕ ಬಟ್ಟೆಗಳು']}
};
export function createPlan(input,place) {
  const l=labels[input.lang];
  const travelers=input.adults+input.children;
  const costs=(k)=>Math.round(place.budget*(input.adults+input.children*0.65)*k);
  const reduced=(input.budget&&input.budget<costs(daysBetween(input.departure,input.returnDate)))||input.style==='Budget';
  const stayFactor=input.stay==='Resort'?0.75:input.stay==='Hostel'?0.28:0.55;
  const interests=input.preferences.toLowerCase().split(/[\s,;]+/).filter(x=>x.length>2);
  const attractions=place.attractions.slice();
  if(input.style==='Relaxed') attractions.reverse();
  if(interests.length) {
    const relevance=name=>interests.filter(x=>name.toLowerCase().includes(x)).length;
    attractions.sort((a,b)=>relevance(b)-relevance(a));
  }
  const count=daysBetween(input.departure,input.returnDate);
  const groupCost=place.budget*(input.adults+input.children*0.65);
  const local=(en,hi,kn)=>({en,hi,kn})[input.lang];
  const meal=input.food || place.food;
  const districtPlans={
  'new-delhi':[
    ['Humayun’s Tomb','Sunder Nursery','Dinner in Nizamuddin'],
    ['Red Fort','Jama Masjid and the lanes of Chandni Chowk','Old Delhi food stop'],
    ['Lodhi Garden','Khan Market','India Gate and Kartavya Path']
  ],
  paris:[
    ['Trocadéro','Eiffel Tower and the Champ de Mars','Seine riverside walk'],
    ['Louvre','Tuileries Garden','Dinner near Palais-Royal'],
    ['Sacré-Cœur','Montmartre and Place du Tertre','Dinner near Abbesses']
  ],
  kyoto:[
    ['Kiyomizu-dera','Sannenzaka and Ninenzaka','Gion evening walk'],
    ['Fushimi Inari Taisha','Tōfuku-ji','Dinner near Kyoto Station'],
    ['Arashiyama Bamboo Grove','Tenryū-ji and the Katsura River','Dinner in central Kyoto']
  ]
  };
  const itinerary=districtPlans[place.id]?.slice(0,count);
  if(place.id==='new-delhi'&&itinerary?.length>1&&new Date((indexDay(input.departure)+1)*86400000).getUTCDay()===1){
    const alternative=itinerary.length>2?2:0;
    [itinerary[1],itinerary[alternative]]=[itinerary[alternative],itinerary[1]];
  }
  const days=Array.from({length:count},(_,i)=>{
    const activities=[];
    function add(period,name,duration,cost,transport=input.transport){
      activities.push({period,name,duration,transport,cost,distance:null});
    }
    const curated=itinerary?.[i];
    const arrival=i===0&&count>1;
    const departure=i===count-1&&count>1;
    if(arrival) add(l.morning,`${l.arrival} · ${input.origin} → ${place.name}`,local('Allow time for transfer','स्थानांतरण के लिए समय रखें','ವರ್ಗಾವಣೆಗೆ ಸಮಯ ಇರಲಿ'),0);
    if(curated){
      if(!arrival) add(l.morning,curated[0],'90 min',costs(0.10));
      add(l.afternoon,arrival?curated.slice(0,2).join(' → '):curated[1],arrival?'150 min':'120 min',costs(0.12));
      add(l.evening,curated[2]+(input.food?' · '+input.food:''),'60–90 min',costs(0.18));
    }else{
      const sight=attractions[i];
      if(sight) add(arrival?l.afternoon:l.morning,sight,input.style==='Relaxed'?'60–90 min':'90–120 min',costs(0.12));
      if(i===0){
        add(arrival?l.evening:l.afternoon,local('Local meal','स्थानीय भोजन','ಸ್ಥಳೀಯ ಊಟ')+' · '+meal,'60 min',costs(0.18));
      }else if(sight&&!departure){
        add(l.afternoon,local('Explore the area around','आसपास का इलाका देखें','ಸುತ್ತಲಿನ ಪ್ರದೇಶ ನೋಡಿ')+' '+sight,'60–90 min',costs(0.10),local('Walk or local transit','पैदल या स्थानीय परिवहन','ನಡಿಗೆ ಅಥವಾ ಸ್ಥಳೀಯ ಸಾರಿಗೆ'));
      }else if(!sight&&!departure){
        add(l.afternoon,local('Flexible day in','अपने समय पर घूमें','ನಿಮ್ಮ ಸಮಯಕ್ಕೆ ತಕ್ಕಂತೆ ಸುತ್ತಾಡಿ')+' '+place.name,local('At your pace','अपनी गति से','ನಿಮ್ಮ ವೇಗದಲ್ಲಿ'),costs(0.15));
      }
    }
    const date=new Date((indexDay(input.departure)+i)*86400000).toISOString().slice(0,10);
    if(departure) add(local('Departure','प्रस्थान','ನಿರ್ಗಮನ'),local('Check out and allow time for your onward journey','चेक-आउट और आगे की यात्रा के लिए समय रखें','ಚೆಕ್-ಔಟ್ ಮಾಡಿ, ಮುಂದಿನ ಪ್ರಯಾಣಕ್ಕೆ ಸಮಯ ಬಿಡಿ'),local('Confirm your departure time','प्रस्थान का समय जाँचें','ನಿರ್ಗಮನ ಸಮಯ ಪರಿಶೀಲಿಸಿ'),0);
    if(!departure&&count>1) add(local('Overnight','रात्रि विश्राम','ರಾತ್ರಿ ವಾಸ್ತವ್ಯ'),local('Accommodation estimate','ठहरने का अनुमान','ವಸತಿ ಅಂದಾಜು')+' · '+input.stay,local('1 night','1 रात','1 ರಾತ್ರಿ'),Math.round(groupCost*stayFactor*(reduced?0.75:1)),'—');
    return {date,activities};
  });
  return {title:`${place.name} · ${count} ${input.lang==='hi'?'दिन':input.lang==='kn'?'ದಿನಗಳು':'days'}`,departure:input.departure,returnDate:input.returnDate,destination:place.id,travelers,budget:input.budget,packing:l.packing,days,total:days.flatMap(d=>d.activities).reduce((a,b)=>a+b.cost,0),expenses:[]};
}
const tripFields='t.id,t.title,t.departure,t.public,t.created_at,i.data';
async function recordPlace(db,req) {
 const place=await db.one('SELECT data FROM destinations WHERE id=$1 AND active',[placeId.parse(req.params.id)]);
 if(!place) fail(404,'Destination not found');
 return place.data;
}
const providerHeaders={'User-Agent':'TravelMateAI/1.0 (https://github.com/weexy59/travelmate-ai)'};
async function providerJson(url,timeout=12000) {
  const response=await fetch(url,{headers:providerHeaders,signal:AbortSignal.timeout(timeout)});
  if(!response.ok) throw new Error('Provider returned '+response.status);
  return response.json();
}
const overpass=(query,timeout)=>Promise.any(['https://overpass-api.de/api/interpreter','https://overpass.kumi.systems/api/interpreter'].map(origin=>providerJson(origin+'?'+query,timeout)));
async function fallbackWeather(place) {
  const url='https://api.met.no/weatherapi/locationforecast/2.0/compact?'+new URLSearchParams({lat:place.lat.toFixed(4),lon:place.lon.toFixed(4)});
  const {properties}=await providerJson(url);
  const [first]=properties.timeseries;
  const now=first.data.instant.details;
  const descriptions={clearsky:0,fair:1,partlycloudy:2,cloudy:3,fog:45};
  const symbol=first.data.next_1_hours?.summary.symbol_code?.split('_')[0]||'cloudy';
  const code=descriptions[symbol]??(symbol.includes('thunder')?95:symbol.includes('snow')?73:61);
  const days=new Map();
  for(const point of properties.timeseries){
    const day=point.time.slice(0,10);
    if(!days.has(day)) days.set(day,[]);
    days.get(day).push(point.data.instant.details.air_temperature);
  }
  const forecast=[...days.entries()].slice(0,5);
  return {source:'MET Norway',current:{temperature_2m:now.air_temperature,relative_humidity_2m:now.relative_humidity,weather_code:code,wind_speed_10m:now.wind_speed*3.6},daily:{time:forecast.map(([date])=>date),temperature_2m_max:forecast.map(([,values])=>Math.max(...values)),temperature_2m_min:forecast.map(([,values])=>Math.min(...values)),precipitation_probability_max:forecast.map(()=>null)}};
}
export function travel(app,db) {
  app.get('/api/destinations',async(req,res)=>{
    const q=z.object({q:z.string().max(100).default(''),country:z.string().max(80).optional(),region:z.string().max(80).optional(),category:z.enum(categories).optional(),
      budget:z.coerce.number().min(0).optional(),duration:z.coerce.number().int().min(1).optional(),climate:z.enum(['Cool','Tropical','Varied']).optional(),adventure:z.enum(['Low','Moderate','High']).optional(),traveler:z.enum(['family','couple','solo']).optional(),sort:z.enum(['popularity','budget','rating']).default('popularity'),offset:z.coerce.number().int().min(0).default(0),limit:z.coerce.number().int().min(1).max(100).default(24)}).parse(req.query);
    const all=(await db.rows(`SELECT data, (SELECT round(avg(r.rating),1)::float FROM reviews r WHERE r.destination_id=d.id AND r.status='published') AS rating,
       (SELECT count(*)::int FROM reviews r WHERE r.destination_id=d.id AND r.status='published') AS reviews FROM destinations d WHERE active`)).map(({data,rating,reviews})=>({...data,rating,reviews}));
    const tokens=q.q.trim().toLowerCase().split(/\s+/);
    const matches=all.filter(p=>tokens.every(t=>[p.name,p.country,p.region,p.category,...p.attractions].join(' ').toLowerCase().includes(t)) &&
      ['country','region','category','climate','adventure'].every(k=>!q[k]||p[k]===q[k]) &&
      (q.budget===undefined||p.budget<=q.budget) && (!q.duration||p.duration<=q.duration) && (!q.traveler||p[q.traveler]));
    const order={popularity:(a,b)=>b.popularity-a.popularity,budget:(a,b)=>a.budget-b.budget,rating:(a,b)=>(b.rating||0)-(a.rating||0)||b.popularity-a.popularity};
    res.json({items:matches.sort(order[q.sort]).slice(q.offset,q.offset+q.limit),total:matches.length,
      countries:[...new Set(all.map(p=>p.country))].sort(),regions:[...new Set(all.filter(p=>!q.country||p.country===q.country).map(p=>p.region))].sort(),categories});
  });
  app.get('/api/destinations/:id',async(req,res)=>{
    const place=await recordPlace(db,req);
    if(req.user) await db.query('INSERT INTO bookmarks(user_id,destination_id) VALUES($1,$2) ON CONFLICT(user_id,destination_id) DO UPDATE SET updated_at=now()',[req.user.id,place.id]);
    res.json(place);
  });
  app.get('/api/destinations/:id/photo',async(req,res)=>{
    const place=await recordPlace(db,req);
    if(place.id==='paris') return res.json({url:'https://upload.wikimedia.org/wikipedia/commons/thumb/7/73/Eiffel_Tower_from_Champ-de-Mars_by_Thomas_Depenbusch.jpg/960px-Eiffel_Tower_from_Champ-de-Mars_by_Thomas_Depenbusch.jpg',title:'Eiffel Tower from the Champ de Mars',source:'https://commons.wikimedia.org/wiki/File:Eiffel_Tower_from_Champ-de-Mars_by_Thomas_Depenbusch.jpg'});
    const params=new URLSearchParams({action:'query',format:'json',generator:'geosearch',ggscoord:`${place.lat}|${place.lon}`,ggsradius:'10000',ggslimit:'12',prop:'pageimages',pithumbsize:'900',pilicense:'free'});
    try {
      const direct=new URLSearchParams({action:'query',format:'json',titles:place.name,redirects:'1',prop:'pageimages|pageprops',pithumbsize:'900',pilicense:'free'});
      const responses=await Promise.allSettled([direct,params].map(query=>providerJson('https://en.wikipedia.org/w/api.php?'+query,8000)));
      const pages=responses.flatMap(result=>result.status==='fulfilled'?Object.values(result.value.query?.pages||{}):[]);
      const matched=pages.find(page=>!Object.hasOwn(page.pageprops||{},'disambiguation')&&page.thumbnail?.source?.startsWith('https://upload.wikimedia.org/'));
      if(matched) return res.set('Cache-Control','public, max-age=86400').json({url:matched.thumbnail.source,title:matched.title,source:'https://en.wikipedia.org/?curid='+matched.pageid});
    } catch {}
    res.set('Cache-Control','public, max-age=300').json(null);
  });
  app.get('/api/places/search',async(req,res)=>{
    const {lat,lon,kind,q}=z.object({lat:z.coerce.number().min(-90).max(90),lon:z.coerce.number().min(-180).max(180),kind:z.enum(['hotels','restaurants']),q:z.string().trim().max(100).default('')}).parse(req.query);
    const tags=kind==='hotels'?'["tourism"~"^(hotel|hostel|guest_house|motel|apartment|resort|camp_site)$"]':'["amenity"~"^(restaurant|cafe|fast_food|food_court|bar|pub|ice_cream)$"]';
    const query=new URLSearchParams({data:`[out:json][timeout:15];nwr(around:7000,${lat},${lon})${tags}["name"];out center qt 700;`});
    try {
      const {elements}=await overpass(query,9000).catch(async()=>{
        const lookup=new URLSearchParams({q:q||(kind==='hotels'?'hotel':'restaurant'),format:'jsonv2',bounded:'1',viewbox:[lon-.055,lat+.045,lon+.055,lat-.045].join(','),limit:'35'});
        const places=await providerJson('https://nominatim.openstreetmap.org/search?'+lookup,8000);
        const allowed=kind==='hotels'?['hotel','hostel','guest_house','motel','apartment','resort','camp_site']:['restaurant','cafe','fast_food','food_court','bar','pub','ice_cream'];
        return {elements:places.filter(x=>allowed.includes(x.type)).map(x=>({type:x.osm_type,id:x.osm_id,lat:Number(x.lat),lon:Number(x.lon),tags:{name:x.name||x.display_name.split(',')[0],amenity:x.type}}))};
      });
      const distance=(a,b)=>Math.hypot(a-lat,(b-lon)*Math.cos(lat*Math.PI/180));
      const entries=elements.map(x=>({id:x.type+x.id,name:x.tags.name,type:x.tags.tourism||x.tags.amenity,cuisine:x.tags.cuisine,hours:x.tags.opening_hours,lat:x.lat??x.center?.lat,lon:x.lon??x.center?.lon})).filter(x=>Number.isFinite(x.lat)&&Number.isFinite(x.lon));
      const terms=q.toLowerCase().split(/\s+/);
      res.set('Cache-Control','public, max-age=180').json(entries.filter(x=>terms.every(term=>[x.name,x.type,x.cuisine].join(' ').toLowerCase().includes(term))).sort((a,b)=>distance(a.lat,a.lon)-distance(b.lat,b.lon)).slice(0,40));
    } catch { fail(503,'Local listings are temporarily unavailable. Use the map search link to continue.'); }
  });
  app.get('/api/destinations/:id/weather',async(req,res)=>{
    const p=await recordPlace(db,req);
    try {
      const q=new URLSearchParams({latitude:p.lat,longitude:p.lon,current:'temperature_2m,relative_humidity_2m,weather_code,apparent_temperature,wind_speed_10m',daily:'temperature_2m_max,temperature_2m_min,precipitation_probability_max',timezone:'auto',forecast_days:'5'});
      const weather=await providerJson('https://api.open-meteo.com/v1/forecast?'+q,7000).catch(()=>fallbackWeather(p));
      res.set('Cache-Control','public, max-age=600').json(weather);
    } catch { fail(503,'Weather is temporarily unavailable'); }
  });
  app.get('/api/destinations/:id/nearby',async(req,res)=>{
    const p=await recordPlace(db,req);
    try {
      const q=new URLSearchParams({data:`[out:json][timeout:10];nwr(around:3500,${Number(p.lat)},${Number(p.lon)})["tourism"~"attraction|museum|hotel|hostel"]["name"];out center 35;`});
      const data=await overpass(q,13000);
      res.json(data.elements.map(x=>({id:x.type+x.id,name:x.tags.name,type:x.tags.tourism,lat:x.lat??x.center?.lat,lon:x.lon??x.center?.lon})).filter(p=>Number.isFinite(p.lat)&&Number.isFinite(p.lon)));
    }catch { fail(503,'Nearby places are temporarily unavailable'); }
  });
  app.get('/api/route',async(req,res)=>{
    const coordinates=z.string().regex(/^-?\d{1,3}(?:\.\d{1,10})?,-?\d{1,3}(?:\.\d{1,10})?$/);
    const {from,to}=z.object({from:coordinates,to:coordinates}).parse(req.query);
    try {
      const reply=await fetch(`https://router.project-osrm.org/route/v1/driving/${from};${to}?overview=simplified&geometries=geojson`,{signal:AbortSignal.timeout(11000)});
      if(!reply.ok) throw new Error();
      const result=(await reply.json()).routes?.[0];
      if(!result) fail(404,'No driving route found');
      res.json({distance:result.distance,duration:result.duration,geometry:result.geometry});
    }catch(error){if(error.status) throw error; fail(503,'Routing is temporarily unavailable');}
  });
  app.get('/api/currency',async(req,res)=>{
    const to=z.enum(['USD','EUR','GBP','JPY','AUD','CAD','CHF','SGD','NZD','KRW','THB','IDR','MYR']).parse(req.query.to);
    try{
      const response=await fetch('https://api.frankfurter.dev/v1/latest?base=INR&symbols='+to,{signal:AbortSignal.timeout(10000)});
      if(!response.ok) throw new Error();
      const data=await response.json();
      if(!Number.isFinite(data.rates?.[to])) throw new Error();
      res.json({rate:data.rates[to],date:data.date});
    }catch{fail(503,'Currency rates are temporarily unavailable');}
  });
  app.get('/api/geocode',async(req,res)=>{
    const name=text(90).parse(req.query.q);
    try {
      const locations=await providerJson('https://geocoding-api.open-meteo.com/v1/search?count=5&name='+encodeURIComponent(name),7000).then(result=>result.results||[]).catch(async()=>{
        const q=new URLSearchParams({q:name,format:'jsonv2',addressdetails:'1',limit:'5'});
        return (await providerJson('https://nominatim.openstreetmap.org/search?'+q,8000)).map(x=>({id:x.place_id,name:x.name,latitude:Number(x.lat),longitude:Number(x.lon),admin1:x.address?.state,country:x.address?.country}));
      });
      res.set('Cache-Control','public, max-age=600').json(locations);
    }catch { fail(503,'Location search is temporarily unavailable'); }
  });
  app.post('/api/planner',async(req,res)=>{
    const input=plan.parse(req.body);
    const p=await db.one('SELECT data FROM destinations WHERE id=$1 AND active',[input.destination]);
    if(!p) fail(404,'Destination not found');
    res.json(createPlan(input,p.data));
  });
  app.post('/api/trips',requireUser,async(req,res)=>{
    const p=itinerary.parse(req.body);
    const trip=randomUUID();
    await db.query(`WITH added AS (INSERT INTO trips(id,user_id,title,departure) VALUES($1,$2,$3,$4) RETURNING id)
      INSERT INTO itineraries(trip_id,data) SELECT id,$5 FROM added`,[trip,req.user.id,p.title,p.departure,p]);
    res.status(201).json({id:trip});
  });
  app.get('/api/trips/:id',async(req,res)=>{
    const trip=await db.one(`SELECT ${tripFields},(t.user_id=$2) AS owner,(t.user_id=$2 OR EXISTS(SELECT 1 FROM trip_members m WHERE m.trip_id=t.id AND m.user_id=$2)) AS editable
      FROM trips t JOIN itineraries i ON i.trip_id=t.id WHERE t.id=$1 AND (t.public OR t.user_id=$2 OR EXISTS(SELECT 1 FROM trip_members m WHERE m.trip_id=t.id AND m.user_id=$2))`,[id.parse(req.params.id),req.user?.id||null]);
    if(!trip) fail(404,'Trip not found');
    res.json(trip.editable?trip:{...trip,data:{...trip.data,expenses:[]}});
  });
  app.patch('/api/trips/:id',requireUser,async(req,res)=>{
    const input=z.object({data:itinerary.optional(),public:z.boolean().optional()}).parse(req.body);
    const key=id.parse(req.params.id);
    if(input.public!==undefined) {
      const result=await db.one('UPDATE trips SET public=$1 WHERE id=$2 AND user_id=$3 RETURNING id',[input.public,key,req.user.id]);
      if(!result) fail(404,'Trip not found');
    }
    if(input.data){
      const result=await db.one(`WITH changed AS (UPDATE trips t SET title=$1,departure=$2 WHERE t.id=$3 AND (t.user_id=$4 OR EXISTS(SELECT 1 FROM trip_members m WHERE m.trip_id=t.id AND m.user_id=$4)) RETURNING id)
        UPDATE itineraries SET data=$5,updated_at=now() FROM changed WHERE trip_id=changed.id RETURNING trip_id`,[input.data.title,input.data.departure,key,req.user.id,input.data]);
      if(!result) fail(404,'Trip not found');
    }
    res.json({ok:true});
  });
  app.delete('/api/trips/:id',requireUser,async(req,res)=>{
    const result=await db.one('DELETE FROM trips WHERE id=$1 AND user_id=$2 RETURNING id',[id.parse(req.params.id),req.user.id]);
    if(!result) fail(404,'Trip not found');
    res.sendStatus(204);
  });
  app.post('/api/trips/:id/members',requireUser,async(req,res)=>{
    const address=z.email().parse(req.body.email).toLowerCase();
    const result=await db.one(`INSERT INTO trip_members SELECT t.id,u.id FROM trips t CROSS JOIN users u WHERE t.id=$1 AND t.user_id=$2 AND u.email=$3 AND u.active AND u.id<>t.user_id
      ON CONFLICT (trip_id,user_id) DO UPDATE SET user_id=excluded.user_id RETURNING trip_id`,[id.parse(req.params.id),req.user.id,address]);
    if(!result) fail(404,'Trip or collaborator not found');
    res.json({ok:true});
  });
  app.get('/api/favorites',requireUser,async(req,res)=>res.json((await db.rows('SELECT destination_id FROM favorites WHERE user_id=$1',[req.user.id])).map(x=>x.destination_id)));
  app.put('/api/favorites/:id',requireUser,async(req,res)=>{
    const p=await recordPlace(db,req);
    await db.query('INSERT INTO favorites(user_id,destination_id) VALUES($1,$2) ON CONFLICT DO NOTHING',[req.user.id,p.id]);res.sendStatus(204);
  });
  app.delete('/api/favorites/:id',requireUser,async(req,res)=>{
    await db.query('DELETE FROM favorites WHERE user_id=$1 AND destination_id=$2',[req.user.id,placeId.parse(req.params.id)]);res.sendStatus(204);
  });
  app.get('/api/stays',async(req,res)=>{
    const key=req.query.destination?placeId.parse(req.query.destination):null;
    const search=typeof req.query.q==='string'?req.query.q.trim().toLowerCase():null;
    const hotels=await db.rows('SELECT h.*,d.name AS destination,(EXISTS(SELECT 1 FROM favorite_hotels f WHERE f.hotel_id=h.id AND f.user_id=$2)) AS saved FROM hotels h JOIN destinations d ON d.id=h.destination_id WHERE d.active AND ($1::text IS NULL OR d.id=$1) ORDER BY h.name',[key,req.user?.id||null]);
    const restaurants=await db.rows('SELECT r.*,d.name AS destination FROM restaurants r JOIN destinations d ON d.id=r.destination_id WHERE d.active AND ($1::text IS NULL OR d.id=$1) ORDER BY r.name',[key]);
    const matches=x=>!search||[x.name,x.destination,x.data.type].join(' ').toLowerCase().includes(search);
    res.json({hotels:hotels.filter(matches),restaurants:restaurants.filter(matches)});
  });
  app.put('/api/hotel-favorites/:id',requireUser,async(req,res)=>{
    const result=await db.one('INSERT INTO favorite_hotels SELECT $1,id FROM hotels WHERE id=$2 ON CONFLICT (user_id,hotel_id) DO UPDATE SET hotel_id=excluded.hotel_id RETURNING hotel_id',[req.user.id,placeId.parse(req.params.id)]);
    if(!result) fail(404,'Hotel not found');res.sendStatus(204);
  });
  app.delete('/api/hotel-favorites/:id',requireUser,async(req,res)=>{
    await db.query('DELETE FROM favorite_hotels WHERE user_id=$1 AND hotel_id=$2',[req.user.id,placeId.parse(req.params.id)]);res.sendStatus(204);
  });
  app.get('/api/destinations/:id/reviews',async(req,res)=>{
    const rows=await db.rows(`SELECT r.id,r.rating,r.body,r.photo,r.status,r.created_at,u.name,(r.user_id=$2) AS own FROM reviews r JOIN users u ON u.id=r.user_id
      WHERE destination_id=$1 AND (r.status='published' OR r.user_id=$2) ORDER BY r.created_at DESC LIMIT 80`,[placeId.parse(req.params.id),req.user?.id||null]);
    res.json(rows);
  });
  app.put('/api/destinations/:id/reviews',requireUser,async(req,res)=>{
    const p=await recordPlace(db,req);
    const input=z.object({rating:z.number().int().min(1).max(5),body:text(2400),photo:photo.default('')}).parse(req.body);
    await db.query(`INSERT INTO reviews(id,user_id,destination_id,rating,body,photo) VALUES($1,$2,$3,$4,$5,$6)
      ON CONFLICT(user_id,destination_id) DO UPDATE SET rating=excluded.rating,body=excluded.body,photo=excluded.photo,status='pending',reported=false`,[randomUUID(),req.user.id,p.id,input.rating,input.body,input.photo]);
    res.status(202).json({ok:true});
  });
  app.post('/api/reviews/:id/report',requireUser,async(req,res)=>{
    await db.query("UPDATE reviews SET reported=true WHERE id=$1 AND status='published'",[id.parse(req.params.id)]);res.sendStatus(204);
  });
  app.delete('/api/reviews/:id',requireUser,async(req,res)=>{
    await db.query('DELETE FROM reviews WHERE id=$1 AND user_id=$2',[id.parse(req.params.id),req.user.id]);res.sendStatus(204);
  });
  app.get('/api/dashboard',requireUser,async(req,res)=>{
    const args=[req.user.id];
    const [trips,favorites,recent,chats,notifications,hotels]=await Promise.all([
      db.rows(`SELECT ${tripFields} FROM trips t JOIN itineraries i ON i.trip_id=t.id WHERE t.user_id=$1 OR EXISTS(SELECT 1 FROM trip_members m WHERE m.trip_id=t.id AND m.user_id=$1) ORDER BY t.created_at DESC LIMIT 50`,args),
      db.rows('SELECT d.data FROM favorites f JOIN destinations d ON d.id=f.destination_id WHERE f.user_id=$1 AND d.active ORDER BY f.created_at DESC LIMIT 50',args),
      db.rows('SELECT d.data FROM bookmarks b JOIN destinations d ON d.id=b.destination_id WHERE b.user_id=$1 AND d.active ORDER BY b.updated_at DESC LIMIT 12',args),
      db.rows('SELECT id,title,updated_at FROM chat_sessions WHERE user_id=$1 ORDER BY updated_at DESC LIMIT 6',args),
      db.rows('SELECT id,body,due,read FROM notifications WHERE user_id=$1 ORDER BY due LIMIT 50',args),
      db.rows('SELECT h.id,h.name,d.name AS destination FROM favorite_hotels f JOIN hotels h ON f.hotel_id=h.id JOIN destinations d ON d.id=h.destination_id WHERE f.user_id=$1 ORDER BY h.name LIMIT 50',args)
    ]);
    const count=await db.one('SELECT count(*)::int AS total FROM bookmarks WHERE user_id=$1',args);
    const visited=new Set([...favorites.map(x=>x.data.id),...recent.map(x=>x.data.id),...trips.map(x=>x.data.destination)]);
    const pool=(await db.rows('SELECT data FROM destinations WHERE active')).map(x=>x.data);
    const signals=pool.filter(x=>visited.has(x.id));
    const interests=req.user.preferences.toLowerCase().split(/[\s,;]+/).filter(x=>x.length>2);
    const sampleBudget=trips.length?trips.reduce((sum,x)=>sum+x.data.total/x.data.travelers/x.data.days.length,0)/trips.length:0;
    const recommendations=interests.length||signals.length?pool.filter(p=>!visited.has(p.id)).map(place=>{
      const fields=[place.category,place.region,place.country,place.food,...place.attractions].join(' ').toLowerCase();
      const interestMatch=interests.length?interests.filter(x=>fields.includes(x)).length/interests.length:0;
      const similar=signals.length?signals.filter(x=>x.category===place.category).length/signals.length:0;
      const budgetMatch=sampleBudget?Math.min(1,sampleBudget/place.budget):0;
      return {place,score:Math.round(interestMatch*55+similar*30+budgetMatch*15)};
    }).filter(x=>x.score>0).sort((a,b)=>b.score-a.score||b.place.popularity-a.place.popularity).slice(0,4):[];
    res.json({trips,favorites:favorites.map(x=>x.data),recent:recent.map(x=>x.data),explored:count.total,chats,notifications,hotels,recommendations});
  });
  app.post('/api/notifications',requireUser,async(req,res)=>{
    const {body,due}=z.object({body:text(250),due:z.iso.datetime({offset:true})}).parse(req.body);
    await db.query('INSERT INTO notifications(id,user_id,body,due) VALUES($1,$2,$3,$4)',[randomUUID(),req.user.id,body,due]);res.sendStatus(201);
  });
  app.patch('/api/notifications/:id',requireUser,async(req,res)=>{
    await db.query('UPDATE notifications SET read=true WHERE id=$1 AND user_id=$2',[id.parse(req.params.id),req.user.id]);res.sendStatus(204);
  });
}

const adminPlace=z.object({name:text(100),country:text(80),region:text(80),category:z.enum(categories),lat:z.number().min(-90).max(90),lon:z.number().min(-180).max(180),budget:z.number().int().min(0),months:text(120),attractions:z.array(text(120)).min(1).max(25),food:text(120),festival:text(120),photo:z.union([z.url({protocol:/^https$/}),z.string().regex(/^\/images\/[a-z0-9-]+\.jpg$/),z.null()]),description:z.object({en:text(600),hi:text(600),kn:text(600)}),duration:z.number().int().min(1).max(21),climate:z.enum(['Cool','Tropical','Varied']),adventure:z.enum(['Low','Moderate','High']),family:z.boolean(),couple:z.boolean(),solo:z.boolean(),popularity:z.number().int()});
export function admin(app,db) {
  app.use('/api/admin',requireUser,requireAdmin);
  app.get('/api/admin/feedback',async(req,res)=>{
    res.json(await db.rows('SELECT id,area,rating,comment,created_at FROM product_feedback ORDER BY created_at DESC,id DESC LIMIT 100'));
  });
  app.get('/api/admin',async(req,res)=>{
    const [users,reviews,destinations,hotels,restaurants]=await Promise.all([
      db.rows('SELECT u.id,u.name,u.email,u.active,u.verified,(a.user_id IS NOT NULL) AS admin FROM users u LEFT JOIN admins a ON u.id=a.user_id ORDER BY u.created_at DESC LIMIT 200'),
      db.rows('SELECT r.id,r.body,r.rating,r.reported,r.status,d.name FROM reviews r JOIN destinations d ON d.id=r.destination_id ORDER BY r.reported DESC,r.created_at DESC LIMIT 200'),
      db.rows('SELECT id,name,active,data FROM destinations ORDER BY name LIMIT 500'),
      db.rows('SELECT id,name,destination_id,data FROM hotels ORDER BY name LIMIT 500'),
      db.rows('SELECT id,name,destination_id,data FROM restaurants ORDER BY name LIMIT 500')
    ]);
    const stats=await db.one('SELECT (SELECT count(*)::int FROM users) AS users,(SELECT count(*)::int FROM destinations WHERE active) AS places,(SELECT count(*)::int FROM trips) AS trips,(SELECT count(*)::int FROM chat_sessions) AS chats');
    res.json({users,reviews,destinations,hotels,restaurants,stats});
  });
  app.patch('/api/admin/users/:id',async(req,res)=>{
    const key=id.parse(req.params.id);
    const active=z.boolean().parse(req.body.active);
    const changed=await db.one(`WITH changed AS (UPDATE users SET active=$1 WHERE id=$2 AND NOT EXISTS(SELECT 1 FROM admins a WHERE a.user_id=$2) RETURNING id),
      revoked AS (DELETE FROM sessions WHERE user_id IN (SELECT id FROM changed) AND $1=false) SELECT id FROM changed`,[active,key]);
    if(!changed) fail(404,'User not found');res.sendStatus(204);
  });
  app.patch('/api/admin/reviews/:id',async(req,res)=>{
    const status=z.enum(['published','rejected','pending']).parse(req.body.status);
    await db.query('UPDATE reviews SET status=$1,reported=false WHERE id=$2',[status,id.parse(req.params.id)]);res.sendStatus(204);
  });
  app.post('/api/admin/destinations',async(req,res)=>{
    const p=adminPlace.parse(req.body);
    const key=placeId.parse(slug(p.name));
    await db.query('INSERT INTO countries VALUES($1) ON CONFLICT DO NOTHING',[p.country]);
    await db.query('INSERT INTO states VALUES($1,$2) ON CONFLICT DO NOTHING',[p.country,p.region]);
    const result=await db.one('INSERT INTO destinations(id,name,country,region,category,data) VALUES($1,$2,$3,$4,$5,$6) ON CONFLICT DO NOTHING RETURNING id',[key,p.name,p.country,p.region,p.category,{...p,id:key}]);
    if(!result) fail(409,'Destination already exists');res.status(201).json(result);
  });
  app.patch('/api/admin/destinations/:id',async(req,res)=>{
    const key=placeId.parse(req.params.id);
    const row=await db.one('SELECT data,active FROM destinations WHERE id=$1',[key]);
    if(!row) fail(404,'Destination not found');
    const p=adminPlace.parse({...row.data,...req.body});
    const active=z.boolean().parse(req.body.active??row.active);
    await db.query('INSERT INTO countries VALUES($1) ON CONFLICT DO NOTHING',[p.country]);
    await db.query('INSERT INTO states VALUES($1,$2) ON CONFLICT DO NOTHING',[p.country,p.region]);
    await db.query('UPDATE destinations SET name=$1,country=$2,region=$3,category=$4,data=$5,active=$6 WHERE id=$7',[p.name,p.country,p.region,p.category,{...p,id:key},active,key]);
    res.sendStatus(204);
  });
  app.delete('/api/admin/destinations/:id',async(req,res)=>{
    await db.query('UPDATE destinations SET active=false WHERE id=$1',[placeId.parse(req.params.id)]);res.sendStatus(204);
  });
  const listing=z.object({name:text(120),destination_id:placeId,type:text(80),price:z.number().min(0),rating:z.number().min(0).max(5),details:text(600),photo:z.union([z.url({protocol:/^https$/}),z.literal('')]).optional(),booking:z.union([z.url({protocol:/^https$/}),z.literal('')]).optional()});
  app.put('/api/admin/listings/:type/:id',async(req,res)=>{
    const table=z.enum(['hotels','restaurants']).parse(req.params.type);
    const key=placeId.parse(req.params.id);
    const {destination_id,name,...data}=listing.parse(req.body);
    if(!await db.one('SELECT id FROM destinations WHERE id=$1',[destination_id])) fail(404,'Destination not found');
    await db.query(`INSERT INTO ${table}(id,destination_id,name,data) VALUES($1,$2,$3,$4) ON CONFLICT(id) DO UPDATE SET destination_id=excluded.destination_id,name=excluded.name,data=excluded.data`,[key,destination_id,name,{...data,sample:!data.booking}]);
    res.sendStatus(204);
  });
  app.delete('/api/admin/listings/:type/:id',async(req,res)=>{
    const table=z.enum(['hotels','restaurants']).parse(req.params.type);
    await db.query(`DELETE FROM ${table} WHERE id=$1`,[placeId.parse(req.params.id)]);res.sendStatus(204);
  });
}
