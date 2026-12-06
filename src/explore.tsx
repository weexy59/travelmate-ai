import {useEffect,useRef,useState,type FormEvent} from 'react';
import {Link,useNavigate,useParams,useSearchParams} from 'react-router-dom';
import {ArrowUpRight,CloudSun,Compass,Dice5,MapPin,Search,SlidersHorizontal,Star} from 'lucide-react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import {api,categoryLabel,DestinationPhoto,ErrorBox,Loading,money,PageTop,PlaceCard,readImage,useApp,useRequest,type Catalog,type Place} from './core';

export function Explore(){
 const {t,notify}=useApp(),[params,setParams]=useSearchParams(),navigate=useNavigate();
 const [advanced,setAdvanced]=useState(false);
 const q=params.get('q')||'';
 const [value,setValue]=useState(q);
 useEffect(()=>setValue(q),[q]);
 const catalog=useRequest<Catalog>('/destinations?limit=12&'+params);
 const matches=useRequest<Catalog>(value.trim().length>1&&value!==q?'/destinations?limit=5&q='+encodeURIComponent(value):null);
 function set(values:Record<string,string>){
  const next=new URLSearchParams(params);
  if(!('offset' in values)) next.delete('offset');
  for(const [key,v] of Object.entries(values)){if(v)next.set(key,v);else next.delete(key);}
  setParams(next);
 }
 const offset=Number(params.get('offset')||0);
 const filters=[
  ['country',t('Country','देश','ದೇಶ'),catalog.data?.countries||[]],
  ['region',t('State or region','राज्य या क्षेत्र','ರಾಜ್ಯ ಅಥವಾ ಪ್ರದೇಶ'),catalog.data?.regions||[]],
  ['category',t('Category','श्रेणी','ವರ್ಗ'),catalog.data?.categories||[]]
 ] as const;
 return <main className="shell page">
  <PageTop tag={t('Destination guide','गंतव्य गाइड','ತಾಣ ಮಾರ್ಗದರ್ಶಿ')} title={t('Explore destinations','गंतव्य खोजें','ತಾಣಗಳನ್ನು ಅನ್ವೇಷಿಸಿ')} description={t('Find the right place for the way you like to travel.','अपनी यात्रा शैली के लिए सही जगह खोजें।','ನಿಮ್ಮ ಪ್ರವಾಸ ಶೈಲಿಗೆ ಹೊಂದುವ ತಾಣ ಹುಡುಕಿ.')}/>
  <div className="filter-panel panel">
   <form className="inline" onSubmit={e=>{e.preventDefault();set({q:value.trim()});}}><label className="input-icon grow"><Search size={20}/><input placeholder={t('Search by city, country or attraction','शहर, देश या आकर्षण खोजें','ನಗರ, ದೇಶ ಅಥವಾ ಆಕರ್ಷಣೆಯನ್ನು ಹುಡುಕಿ')} aria-label="Search destinations" value={value} onChange={e=>setValue(e.target.value)} list="suggested-destinations"/><datalist id="suggested-destinations">{matches.data?.items.map(p=><option value={p.name} key={p.id}/>)}</datalist></label><button className="button primary">{t('Search','खोजें','ಹುಡುಕಿ')}</button><button type="button" className="button outline" onClick={()=>setAdvanced(x=>!x)} aria-expanded={advanced}><SlidersHorizontal size={17}/>{t('Filters','फ़िल्टर','ಫಿಲ್ಟರ್‌ಗಳು')}</button></form>
   <div className="form-grid four">{filters.map(([key,label,items])=><label key={key}>{label}<select value={params.get(key)||''} onChange={e=>set(key==='country'?{country:e.target.value,region:''}:{[key]:e.target.value})}><option value="">{t('All','सभी','ಎಲ್ಲವೂ')}</option>{items.map(v=><option key={v} value={v}>{key==='category'?categoryLabel(v,t):v}</option>)}</select></label>)}<label>{t('Sort by','क्रमबद्ध करें','ವಿಂಗಡಿಸಿ')}<select value={params.get('sort')||'popularity'} onChange={e=>set({sort:e.target.value})}><option value="popularity">{t('Popularity','लोकप्रियता','ಜನಪ್ರಿಯತೆ')}</option><option value="budget">{t('Lowest budget','सबसे कम बजट','ಕಡಿಮೆ ಬಜೆಟ್')}</option><option value="rating">{t('Rating','रेटिंग','ರೇಟಿಂಗ್')}</option></select></label></div>
   {advanced&&<div className="form-grid five">
     <label>{t('Max daily budget (₹)','अधिकतम दैनिक बजट (₹)','ಗರಿಷ್ಠ ದೈನಂದಿನ ಬಜೆಟ್ (₹)')}<input type="number" min="0" defaultValue={params.get('budget')||''} onBlur={e=>set({budget:e.target.value})}/></label>
     <label>{t('Max days','अधिकतम दिन','ಗರಿಷ್ಠ ದಿನಗಳು')}<input type="number" min="1" defaultValue={params.get('duration')||''} onBlur={e=>set({duration:e.target.value})}/></label>
     {[['climate',t('Climate','जलवायु','ಹವಾಮಾನ'),['Cool','Tropical','Varied']],['adventure',t('Adventure level','रोमांच स्तर','ಸಾಹಸ ಮಟ್ಟ'),['Low','Moderate','High']],['traveler',t('Travel type','यात्रा का प्रकार','ಪ್ರವಾಸದ ವಿಧ'),['family','couple','solo']]].map(([key,label,items])=><label key={String(key)}>{label}<select value={params.get(String(key))||''} onChange={e=>set({[String(key)]:e.target.value})}><option value="">{t('Any','कोई भी','ಯಾವುದಾದರೂ')}</option>{(items as string[]).map(v=><option key={v} value={v}>{v}</option>)}</select></label>)}
   </div>}
  </div>
  <div className="result-bar"><strong>{catalog.data?.total??0} {t('destinations','गंतव्य','ತಾಣಗಳು')}</strong><button className="button outline" onClick={async()=>{if(!catalog.data?.total)return;const query=new URLSearchParams(params);query.set('limit','1');query.set('offset',String(Math.floor(Math.random()*catalog.data.total)));try{const data=await api<Catalog>('/destinations?'+query);if(data.items[0])navigate('/destination/'+data.items[0].id);}catch(e){notify((e as Error).message,true);}}}><Dice5 size={17}/>{t('Surprise me','मुझे चौंकाएँ','ನನಗೆ ಅಚ್ಚರಿ ನೀಡಿ')}</button></div>
  <ErrorBox message={catalog.error}/>{catalog.busy?<Loading/>:catalog.data?.items.length?<div className="cards">{catalog.data.items.map(place=><PlaceCard key={place.id} place={place}/>)}</div>:<div className="empty panel"><Compass size={30}/>{t('No destinations match these filters.','इन फ़िल्टर से कोई गंतव्य नहीं मिला।','ಈ ಫಿಲ್ಟರ್‌ಗಳಿಗೆ ಹೊಂದುವ ತಾಣ ಸಿಗಲಿಲ್ಲ.')}</div>}
  {(catalog.data?.total||0)>12&&<div className="pagination"><button className="button outline" disabled={offset===0} onClick={()=>set({offset:String(Math.max(0,offset-12))})}>{t('Previous','पिछला','ಹಿಂದಿನ')}</button><span>{offset+1}–{Math.min(offset+12,catalog.data?.total||0)}</span><button className="button outline" disabled={offset+12>=(catalog.data?.total||0)} onClick={()=>set({offset:String(offset+12)})}>{t('Next','अगला','ಮುಂದಿನ')}</button></div>}
 </main>;
}

type Spot={id:string;name:string;type:string;lat:number;lon:number};
type Route={distance:number;duration:number;geometry:{type:'LineString';coordinates:[number,number][]}};
type Location={id:number;name:string;admin1?:string;country?:string;latitude:number;longitude:number};
function directions(lat:number,lon:number){
 return 'https://www.openstreetmap.org/?mlat='+lat+'&mlon='+lon+'#map=15/'+lat+'/'+lon;
}
export function DestinationMap({place}:{place:Place}){
 const {t}=useApp(), element=useRef<HTMLDivElement>(null),map=useRef<L.Map|null>(null),layers=useRef<L.LayerGroup|null>(null);
 const [name,setName]=useState(''),[search,setSearch]=useState(''),[origin,setOrigin]=useState<Location|null>(null),[show,setShow]=useState(false);
 const locations=useRequest<Location[]>(search?'/geocode?q='+encodeURIComponent(search):null);
 const nearby=useRequest<Spot[]>(show?'/destinations/'+place.id+'/nearby':null);
 const route=useRequest<Route>(origin?'/route?from='+origin.longitude+','+origin.latitude+'&to='+place.lon+','+place.lat:null);
 useEffect(()=>{
  if(!element.current)return;
  const m=L.map(element.current,{scrollWheelZoom:false}).setView([place.lat,place.lon],12);
  const tiles=L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png',{maxZoom:19,attribution:'© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'}).addTo(m);
  tiles.once('tileerror',()=>{
   tiles.remove();
   L.tileLayer('https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}.png',{maxZoom:19,attribution:'© OpenStreetMap contributors © CARTO'}).addTo(m);
  });
  const resize=new ResizeObserver(()=>m.invalidateSize());
  resize.observe(element.current);
  map.current=m;layers.current=L.layerGroup().addTo(m);
  return()=>{resize.disconnect();m.remove();map.current=null;layers.current=null;};
 },[place]);
 useEffect(()=>{
  const group=layers.current;if(!group)return;group.clearLayers();
  function marker(lat:number,lon:number,name:string,color:string){
   const popup=document.createElement('span');popup.textContent=name;L.circleMarker([lat,lon],{radius:8,color:'#fff',weight:2,fillColor:color,fillOpacity:1}).addTo(group!).bindPopup(popup);
  }
  marker(place.lat,place.lon,place.name,'#0b594b');
  if(show) nearby.data?.forEach(p=>marker(p.lat,p.lon,p.name,'#cf6b3d'));
  if(origin) marker(origin.latitude,origin.longitude,origin.name,'#335ab0');
  if(route.data&&origin){
   const line=L.polyline(route.data.geometry.coordinates.map(([lon,lat])=>[lat,lon]),{color:'#365bc7',weight:4}).addTo(group);
   map.current?.fitBounds(line.getBounds(),{padding:[30,30]});
  }
 },[place,show,nearby.data,origin,route.data]);
 return <section className="panel detail-panel"><h2>{t('Map and routes','मानचित्र और रास्ते','ನಕ್ಷೆ ಮತ್ತು ಮಾರ್ಗಗಳು')}</h2><div className="map" ref={element}/><a className="button plain" href={directions(place.lat,place.lon)} target="_blank" rel="noreferrer"><MapPin size={16}/>{t('Open in OpenStreetMap')}</a><div className="inline tools"><button className="button outline" onClick={()=>setShow(x=>!x)}>{show?t('Hide nearby places','आसपास की जगहें छिपाएँ','ಹತ್ತಿರದ ತಾಣಗಳನ್ನು ಮರೆಮಾಡಿ'):t('Show nearby places','आसपास की जगहें देखें','ಹತ್ತಿರದ ತಾಣಗಳನ್ನು ನೋಡಿ')}</button><form className="inline grow" onSubmit={e=>{e.preventDefault();setSearch(name.trim());}}><input aria-label="Starting city" placeholder={t('Starting city','प्रस्थान शहर','ಆರಂಭಿಕ ನಗರ')} value={name} onChange={e=>setName(e.target.value)} required/><button className="button primary">{t('Find route','रास्ता खोजें','ಮಾರ್ಗ ಹುಡುಕಿ')}</button></form></div>
 {locations.busy||route.busy||nearby.busy?<Loading/>:null}<ErrorBox message={locations.error||nearby.error||route.error}/>
 {locations.data?.map(l=><button className="button plain" key={l.id} onClick={()=>{setOrigin(l);setSearch('');}}>{[l.name,l.admin1,l.country].filter(Boolean).join(', ')}</button>)}
 {route.data&&origin&&<p>{origin.name} → {place.name} · {(route.data.distance/1000).toFixed(0)} km · {Math.round(route.data.duration/60)} min</p>}
 </section>;
}
type Weather={source?:string;current:{temperature_2m:number;relative_humidity_2m:number;apparent_temperature?:number;wind_speed_10m:number;weather_code:number};daily:{time:string[];temperature_2m_max:number[];temperature_2m_min:number[];precipitation_probability_max:(number|null)[]}};
function weatherCondition(code:number){
 if(code===0)return 'Clear skies';
 if(code<=3)return 'Cloudy';
 if(code<=48)return 'Fog';
 if(code>=95)return 'Thunderstorms';
 if((code>=71&&code<=77)||code===85||code===86)return 'Snow';
 return 'Rain or showers';
}
function WeatherPanel({place}:{place:Place}){
 const {t}=useApp();
 const forecastQuery=new URLSearchParams({latitude:String(place.lat),longitude:String(place.lon),current:'temperature_2m,relative_humidity_2m,weather_code,apparent_temperature,wind_speed_10m',daily:'temperature_2m_max,temperature_2m_min,precipitation_probability_max',timezone:'auto',forecast_days:'5'});
 const weather=useRequest<Weather>('/destinations/'+place.id+'/weather','https://api.open-meteo.com/v1/forecast?'+forecastQuery);
 return <section className="panel detail-panel"><h2><CloudSun size={23}/>{t('Weather & best time to visit','मौसम और यात्रा का सबसे अच्छा समय','ಹವಾಮಾನ ಮತ್ತು ಭೇಟಿಗೆ ಸೂಕ್ತ ಸಮಯ')}</h2><p>{t('Recommended months','सुझाए गए महीने','ಶಿಫಾರಸು ಮಾಡಿದ ತಿಂಗಳುಗಳು')} · {place.months}</p>{weather.busy&&<Loading/>}<ErrorBox message={weather.error}/>{weather.data&&<><div className="weather-now"><strong>{Math.round(weather.data.current.temperature_2m)}°C</strong><div>{weatherCondition(weather.data.current.weather_code)}<p>{weather.data.current.apparent_temperature!=null?'Feels like '+Math.round(weather.data.current.apparent_temperature)+'°C':weather.data.source}</p></div></div><div className="weather-metrics"><span>Humidity <strong>{weather.data.current.relative_humidity_2m}%</strong></span><span>Wind <strong>{Math.round(weather.data.current.wind_speed_10m)} km/h</strong></span></div><h3>Five-day forecast</h3><div className="forecast">{weather.data.daily.time.map((day,i)=><div key={day}><strong>{new Intl.DateTimeFormat(undefined,{weekday:'short',timeZone:'UTC'}).format(new Date(day))}</strong><span>{weather.data!.daily.temperature_2m_min[i]}° / {weather.data!.daily.temperature_2m_max[i]}°</span><small>{weather.data!.daily.precipitation_probability_max[i]===null?'—':weather.data!.daily.precipitation_probability_max[i]+'% '+t('rain','बारिश','ಮಳೆ')}</small></div>)}</div>{(weather.data.daily.precipitation_probability_max[0]??0)>=60&&<p>{t('Rain is likely today. Consider an indoor attraction.','आज बारिश की संभावना है। किसी इनडोर आकर्षण पर विचार करें।','ಇಂದು ಮಳೆಯ ಸಾಧ್ಯತೆ ಇದೆ. ಒಳಾಂಗಣ ಆಕರ್ಷಣೆಯನ್ನು ಪರಿಗಣಿಸಿ.')}</p>}</>}</section>;
}
type Review={id:string;name:string;body:string;rating:number;photo:string;status:string;own:boolean};
function Reviews({place}:{place:Place}){
 const {user,t,notify}=useApp();
 const list=useRequest<Review[]>('/destinations/'+place.id+'/reviews');
 const [body,setBody]=useState(''),[rating,setRating]=useState(5),[photo,setPhoto]=useState(''),[busy,setBusy]=useState(false);
 const own=list.data?.find(r=>r.own);
 useEffect(()=>{setBody(own?.body||'');setRating(own?.rating||5);setPhoto(own?.photo||'');},[own?.id,own?.body,own?.rating,own?.photo]);
 async function save(e:FormEvent){e.preventDefault();setBusy(true);try{await api('/destinations/'+place.id+'/reviews','PUT',{body,rating,photo});list.refresh();notify(t('Review submitted for moderation','समीक्षा मॉडरेशन के लिए भेजी गई','ಮಾಡರೇಶನ್‌ಗಾಗಿ ವಿಮರ್ಶೆ ಸಲ್ಲಿಸಲಾಗಿದೆ'));}catch(e){notify(String((e as Error).message),true);}finally{setBusy(false);}}
 return <section className="panel detail-panel"><h2>{t('Traveller reviews','यात्रियों की समीक्षाएँ','ಪ್ರವಾಸಿಗರ ವಿಮರ್ಶೆಗಳು')}</h2><ErrorBox message={list.error}/>
 {!list.data?.length&&<p>{t('No reviews yet.','अभी तक कोई समीक्षा नहीं है।','ಇನ್ನೂ ವಿಮರ್ಶೆಗಳಿಲ್ಲ.')}</p>}{list.data?.map(r=><article className="review" key={r.id}><strong>{r.name} · {'★'.repeat(r.rating)} {r.own&&r.status!=='published'?' · '+r.status:''}</strong><p>{r.body}</p>{r.photo&&<img src={r.photo} alt="Travel review photo" loading="lazy"/>}{r.own?<button className="button plain" onClick={()=>api('/reviews/'+r.id,'DELETE').then(list.refresh).catch(e=>notify(e.message,true))}>{t('Delete review','समीक्षा हटाएँ','ವಿಮರ್ಶೆ ಅಳಿಸಿ')}</button>:user&&<button className="button plain" onClick={()=>api('/reviews/'+r.id+'/report','POST').then(()=>notify(t('Review reported','समीक्षा रिपोर्ट की गई','ವಿಮರ್ಶೆ ವರದಿ ಮಾಡಲಾಗಿದೆ'))).catch(e=>notify(e.message,true))}>{t('Report','रिपोर्ट करें','ವರದಿ ಮಾಡಿ')}</button>}</article>)}
 {user?<form className="stack" onSubmit={save}><label>{t('Rating','रेटिंग','ರೇಟಿಂಗ್')}<select value={rating} onChange={e=>setRating(+e.target.value)}>{[5,4,3,2,1].map(n=><option key={n} value={n}>{n} / 5</option>)}</select></label><label>{t('Your experience','आपका अनुभव','ನಿಮ್ಮ ಅನುಭವ')}<textarea required maxLength={2400} value={body} onChange={e=>setBody(e.target.value)}/></label><label>{t('Travel photo','यात्रा की तस्वीर','ಪ್ರವಾಸದ ಚಿತ್ರ')}<input type="file" accept="image/png,image/jpeg,image/webp" onChange={e=>readImage(e.target.files?.[0]).then(setPhoto).catch(e=>notify(e.message,true))}/></label><button className="button primary" disabled={busy}>{own?t('Update review','समीक्षा अपडेट करें','ವಿಮರ್ಶೆ ನವೀಕರಿಸಿ'):t('Submit review','समीक्षा भेजें','ವಿಮರ್ಶೆ ಸಲ್ಲಿಸಿ')}</button></form>:<Link className="button outline" to={'/login?next=/destination/'+place.id}>{t('Sign in to review','समीक्षा के लिए साइन इन करें','ವಿಮರ್ಶೆಗೆ ಸೈನ್ ಇನ್ ಮಾಡಿ')}</Link>}</section>;
}
export function Destination(){
 const {id}=useParams(),{t,lang}=useApp();
 const request=useRequest<Place>('/destinations/'+id);
 const p=request.data;
 if(request.busy&&!p)return <Loading/>;
 if(!p||request.error)return <main className="shell page"><ErrorBox message={request.error||'Destination not found'}/></main>;
 return <main className="shell page"><Link className="breadcrumb" to="/explore">{t('Explore destinations','गंतव्य खोजें','ತಾಣಗಳನ್ನು ಅನ್ವೇಷಿಸಿ')}</Link><div className="destination-hero"><DestinationPhoto key={p.id} place={p} hero/><div><span className="hero-pill"><MapPin size={16}/>{p.country==='India'?p.region+', India':p.country}</span><h1>{p.name}</h1><p>{p.description[lang]}</p><Link className="button primary" to={'/planner?destination='+p.id}>{t('Plan a trip here','यहाँ की यात्रा की योजना बनाएँ','ಇಲ್ಲಿಗೆ ಪ್ರವಾಸ ಯೋಜಿಸಿ')}<ArrowUpRight size={17}/></Link></div></div>
 <div className="detail-grid"><div className="stack"><section className="panel detail-panel"><h2>{t('What to explore','क्या देखें','ಏನನ್ನು ನೋಡಬೇಕು')}</h2><ul>{p.attractions.map(a=><li key={a}>{a}</li>)}</ul><p><strong>{t('Local food','स्थानीय भोजन','ಸ್ಥಳೀಯ ಆಹಾರ')}</strong> · {p.food}</p><p><strong>{t('Festival','त्योहार','ಹಬ್ಬ')}</strong> · {p.festival}</p><Link to={'/stays?destination='+p.id}>{t('Explore stays & food','ठहरने और खाने की जगहें देखें','ವಸತಿ ಮತ್ತು ಆಹಾರ ಅನ್ವೇಷಿಸಿ')} <ArrowUpRight size={15}/></Link></section><DestinationMap key={p.id} place={p}/><Reviews place={p}/></div><div className="stack"><section className="panel detail-panel"><h2>{t('Trip at a glance','यात्रा एक नज़र में','ಪ್ರವಾಸದ ಸಂಕ್ಷಿಪ್ತ ನೋಟ')}</h2><p>{money(p.budget,lang)} / {t('day · approximate','दिन · अनुमानित','ದಿನ · ಅಂದಾಜು')}</p><p>{p.duration} {t('days','दिन','ದಿನಗಳು')} · {categoryLabel(p.category,t)}</p><p>{p.climate} · {p.adventure} {t('adventure level','रोमांच स्तर','ಸಾಹಸ ಮಟ್ಟ')}</p></section><WeatherPanel place={p}/></div></div></main>;
}
type Listing={id:string;name:string;destination:string;destination_id:string;saved?:boolean;data:{type:string;rating:number;price:number;sample:boolean;details:string;photo?:string;booking?:string}};
type LocalListing=Spot&{cuisine?:string;hours?:string};
function LivePlaces({kind,destination,initial}:{kind:'hotels'|'restaurants';destination:string|null;initial:string}){
 const [city,setCity]=useState(destination?'':initial),[keyword,setKeyword]=useState(''),[query,setQuery]=useState(''),[lookup,setLookup]=useState(destination?'':initial),[picked,setPicked]=useState<Location|null>(null);
 const destinationInfo=useRequest<Place>(destination?'/destinations/'+destination:null);
 const cities=useRequest<Location[]>(lookup?'/geocode?q='+encodeURIComponent(lookup):null);
 const location=lookup?(picked||cities.data?.[0]):destinationInfo.data;
 const lat=location&&('latitude' in location?location.latitude:location.lat);
 const lon=location&&('longitude' in location?location.longitude:location.lon);
 useEffect(()=>{const timer=setTimeout(()=>setQuery(keyword.trim()),450);return()=>clearTimeout(timer);},[keyword]);
 const url=lat!=null&&lon!=null?'/places/search?'+new URLSearchParams({lat:String(lat),lon:String(lon),kind,q:query}):null;
 const entries=useRequest<LocalListing[]>(url);
 const results=entries.data?.filter(x=>keyword.trim().toLowerCase().split(/\s+/).every(term=>[x.name,x.type,x.cuisine].join(' ').toLowerCase().includes(term)));
 const mapQuery=[keyword,kind==='hotels'?'hotels and stays':'restaurants and cafes',location?.name||lookup||city].filter(Boolean).join(' ');
 return <section className="panel detail-panel local-places"><h2>Search live {kind==='hotels'?'stays':'food and drink'}</h2>
 <form className="inline wrap tools" onSubmit={e=>{e.preventDefault();setPicked(null);setLookup(city.trim());}}>
 <label>City or destination <input value={city} onChange={e=>setCity(e.target.value)} required placeholder="e.g. Kyoto"/></label>
 <button className="button primary">Search city</button></form>
 {cities.data&&cities.data.length>1&&<label>Choose a location <select value={picked?.id||cities.data[0].id} onChange={e=>setPicked(cities.data?.find(c=>String(c.id)===e.target.value)||null)}>{cities.data.map(c=><option key={c.id} value={c.id}>{[c.name,c.admin1,c.country].filter(Boolean).join(', ')}</option>)}</select></label>}
 <div className="inline wrap tools"><label>Filter by name, type or cuisine <input value={keyword} onChange={e=>setKeyword(e.target.value)} placeholder={kind==='hotels'?'e.g. hostel':'e.g. cafe or Italian'}/></label><a className="button outline" href={'https://www.google.com/maps/search/?api=1&query='+encodeURIComponent(mapQuery)} target="_blank" rel="noreferrer">Search Google Maps</a></div>
 {(cities.busy||entries.busy)&&<Loading/>}<ErrorBox message={cities.error||entries.error}/>
 {!cities.busy&&lookup&&!location&&!cities.error&&<p>No matching city. Try its full name or use Google Maps.</p>}
 {!entries.busy&&results&&<><p>{results.length} matching places near {location?.name}. Listings come from OpenStreetMap.</p><div className="cards">{results.map(x=><article key={x.id} className="panel detail-panel"><small>{x.type.replaceAll('_',' ')}{x.cuisine?' · '+x.cuisine.replaceAll(';',', '):''}</small><h3>{x.name}</h3>{x.hours&&<p>{x.hours}</p>}<a className="button outline" href={directions(x.lat,x.lon)} target="_blank" rel="noreferrer">View on map</a></article>)}</div></>}
 </section>;
}
export function Stays(){
 const {t,lang,user,notify}=useApp(),[params]=useSearchParams(),[search,setSearch]=useState(params.get('q')||''),[tab,setTab]=useState<'hotels'|'restaurants'>('hotels'),[type,setType]=useState('');
 const list=useRequest<{hotels:Listing[];restaurants:Listing[]}>('/stays?'+new URLSearchParams({q:search,...(params.get('destination')?{destination:params.get('destination')!}:{})}));
 const entries=list.data?.[tab]||[];
 return <main className="shell page"><PageTop title={t('Stays & food','ठहरना और खाना','ವಸತಿ ಮತ್ತು ಆಹಾರ')} description="Find hotels, hostels, restaurants and cafés by city."/>
 <LivePlaces kind={tab} destination={params.get('destination')} initial={params.get('q')||''}/>
 <div className="panel filter-panel"><div className="tabs">{(['hotels','restaurants'] as const).map(x=><button key={x} className={x===tab?'active':''} onClick={()=>{setTab(x);setType('');}}>{x==='hotels'?t('Hotels','होटल','ಹೋಟೆಲ್‌ಗಳು'):t('Restaurants','रेस्तराँ','ರೆಸ್ಟೋರೆಂಟ್‌ಗಳು')}</button>)}</div><div className="form-grid"><label>{t('Search by name or destination','नाम या गंतव्य से खोजें','ಹೆಸರು ಅಥವಾ ತಾಣದಿಂದ ಹುಡುಕಿ')}<input value={search} onChange={e=>setSearch(e.target.value)}/></label><label>{t('Type','प्रकार','ವಿಧ')}<select value={type} onChange={e=>setType(e.target.value)}><option value="">{t('Any','कोई भी','ಯಾವುದಾದರೂ')}</option>{[...new Set(entries.map(x=>x.data.type))].map(x=><option key={x}>{x}</option>)}</select></label></div></div><ErrorBox message={list.error}/>{list.busy?<Loading/>:<div className="cards">{entries.filter(x=>!type||x.data.type===type).map(x=><article className="panel detail-panel listing" key={x.id}>{x.data.photo&&<img src={x.data.photo} alt={x.name} loading="lazy"/>}<small>{x.data.type} · {x.destination}</small><h3>{x.name}</h3><p><Star size={15}/> {x.data.rating} · {money(x.data.price,lang)} {tab==='hotels'?t('/ night','/ रात','/ ರಾತ್ರಿ'):t('/ person','/ व्यक्ति','/ ವ್ಯಕ್ತಿ')}</p><p>{x.data.details}</p>{x.data.sample&&<small className="chip">{t('Sample listing','नमूना लिस्टिंग','ಮಾದರಿ ಪಟ್ಟಿ')}</small>}<div className="inline wrap">{x.data.booking?<a className="button outline" href={x.data.booking} target="_blank" rel="noreferrer">{t('Booking website','बुकिंग वेबसाइट','ಬುಕಿಂಗ್ ವೆಬ್‌ಸೈಟ್')}</a>:<a className="button outline" href={'https://www.openstreetmap.org/search?query='+encodeURIComponent(x.destination+' '+(tab==='hotels'?'hotels':'restaurants'))} target="_blank" rel="noreferrer">{t('Search this area','यह इलाका खोजें','ಈ ಪ್ರದೇಶವನ್ನು ಹುಡುಕಿ')}</a>}{user&&tab==='hotels'&&<button className="button plain" onClick={()=>api('/hotel-favorites/'+x.id,x.saved?'DELETE':'PUT').then(list.refresh).catch(e=>notify(e.message,true))}>{x.saved?t('Remove','हटाएँ','ತೆಗೆದುಹಾಕಿ'):t('Favourite','पसंदीदा','ಮೆಚ್ಚಿನದು')}</button>}</div></article>)}</div>}{!list.busy&&!entries.length&&<div className="empty panel">{t('No listings found.','कोई लिस्टिंग नहीं मिली।','ಯಾವುದೇ ಪಟ್ಟಿ ಸಿಗಲಿಲ್ಲ.')}</div>}</main>;
}
