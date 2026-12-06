import {createContext,useContext,useEffect,useState,type ReactNode} from 'react';
import { Link,useLocation,useNavigate } from 'react-router-dom';
import { ArrowDownRight, ArrowUpRight, Compass, Heart, MapPin, Mountain, Search, Sparkles, X, CheckCircle2, CircleAlert } from 'lucide-react';

export type Lang='en'|'hi'|'kn';
export type User={id:string;name:string;email:string;lang:Lang;phone:string;country:string;photo:string;preferences:string;verified:boolean;admin:boolean};
export type Place={id:string;name:string;country:string;region:string;category:string;lat:number;lon:number;budget:number;months:string;attractions:string[];food:string;festival:string;photo:string|null;description:Record<Lang,string>;duration:number;climate:string;adventure:string;family:boolean;couple:boolean;solo:boolean;popularity:number;rating?:number|null;reviews?:number};
export type Catalog={items:Place[];total:number;countries:string[];regions:string[];categories:string[]};
export type Activity={period:string;name:string;duration:string;transport:string;cost:number;distance:number|null};
export type Plan={title:string;departure:string;returnDate:string;destination:string;budget:number;total:number;travelers:number;packing:string[];days:{date:string;activities:Activity[]}[];expenses:{name:string;cost:number}[]};
export type Trip={id:string;title:string;departure:string;public:boolean;owner:boolean;editable:boolean;data:Plan};
export type Config={ai:boolean;google:boolean;mail:boolean};
export type Translate=(en:string,hi?:string,kn?:string)=>string;
export const locale={en:'en-IN',hi:'hi-IN',kn:'kn-IN'};
export const money=(value:number,lang:Lang='en')=>new Intl.NumberFormat(locale[lang],{style:'currency',currency:'INR',maximumFractionDigits:0}).format(value);
export async function api<T=void>(path:string,method='GET',body?:unknown,signal?:AbortSignal):Promise<T>{
 const deadline=AbortSignal.timeout(90000);
 const response=await fetch('/api'+path,{method,credentials:'same-origin',signal:signal?AbortSignal.any([signal,deadline]):deadline,headers:body===undefined?undefined:{'Content-Type':'application/json'},body:body===undefined?undefined:JSON.stringify(body)});
 if(!response.ok){const data=await response.json().catch(()=>({}));throw new Error(data.error??('Request failed ('+response.status+')'));}
 if(response.status===204||!response.headers.get('content-type')?.includes('application/json')) return undefined as T;
 return response.json() as Promise<T>;
}
const languages:Lang[]=['en','hi','kn'];
const storedLanguage=()=>{const value=localStorage.getItem('tm-lang') as Lang;return languages.includes(value)?value:'en';};
const Context=createContext<{
 user:User|null;loading:boolean;lang:Lang;setLanguage:(l:Lang)=>void;t:Translate;reload:()=>Promise<User|null>;config:Config;favoriteIds:string[];toggleFavorite:(id:string)=>Promise<void>;notify:(text:string,error?:boolean)=>void
}>(null!);
export function AppProvider({children}:{children:ReactNode}){
 const [user,setUser]=useState<User|null>(null),[loading,setLoading]=useState(true),[lang,setLang]=useState<Lang>(storedLanguage);
 const [config,setConfig]=useState<Config>({ai:false,google:false,mail:false}),[favoriteIds,setFavorites]=useState<string[]>([]);
 const [notice,setNotice]=useState<{text:string;error:boolean}|null>(null);
 const t:Translate=(en,hi,kn)=>lang==='hi'?(hi||en):lang==='kn'?(kn||en):en;
 async function reload(){
  const account=await api<User|null>('/auth/me');setUser(account);
  if(account){setLang(account.lang);setFavorites(await api<string[]>('/favorites'));}
  else setFavorites([]);
  return account;
 }
 useEffect(()=>{reload().catch(()=>{}).finally(()=>setLoading(false));api<Config>('/config').then(setConfig).catch(()=>{});},[]);
 useEffect(()=>{document.documentElement.lang=lang;localStorage.setItem('tm-lang',lang);},[lang]);
 useEffect(()=>{if(notice){const timeout=window.setTimeout(()=>setNotice(null),4200);return()=>clearTimeout(timeout);}},[notice]);
 const notify=(text:string,error=false)=>setNotice({text,error});
 function setLanguage(next:Lang){
  setLang(next);
  if(user) api<User>('/auth/me','PATCH',{lang:next}).then(setUser).catch(error=>notify(error.message,true));
 }
 async function toggleFavorite(id:string){
  const saved=favoriteIds.includes(id);
  await api('/favorites/'+id,saved?'DELETE':'PUT');
  setFavorites(rows=>saved?rows.filter(x=>x!==id):[...rows,id]);
  notify(saved?t('Removed from favourites','पसंदीदा से हटाया','ಮೆಚ್ಚಿನ ಪಟ್ಟಿಯಿಂದ ತೆಗೆದುಹಾಕಲಾಗಿದೆ'):t('Saved to favourites','पसंदीदा में सहेजा गया','ಮೆಚ್ಚಿನ ಪಟ್ಟಿಗೆ ಉಳಿಸಲಾಗಿದೆ'));
 }
 return <Context.Provider value={{user,loading,lang,setLanguage,t,reload,config,favoriteIds,toggleFavorite,notify}}>{children}{notice&&<div className={'toast '+(notice.error?'error':'')} role="status">{notice.error?<CircleAlert size={19}/>:<CheckCircle2 size={19}/>} {notice.text}<button aria-label="Dismiss" onClick={()=>setNotice(null)}><X size={17}/></button></div>}</Context.Provider>;
}
export const useApp=()=>useContext(Context);
export function useRequest<T>(url:string|null,fallbackUrl?:string){
 const [data,setData]=useState<T|null>(null),[error,setError]=useState(''),[busy,setBusy]=useState(Boolean(url)),[version,setVersion]=useState(0);
 useEffect(()=>{
  if(!url){setData(null);setError('');setBusy(false);return;}
  const controller=new AbortController();
  setError('');setBusy(true);
  api<T>(url,'GET',undefined,controller.signal).catch(async error=>{
   if(!fallbackUrl||controller.signal.aborted) throw error;
   const response=await fetch(fallbackUrl,{signal:AbortSignal.any([controller.signal,AbortSignal.timeout(12000)])});
   if(!response.ok) throw error;
   return response.json() as Promise<T>;
  }).then(result=>{if(!controller.signal.aborted)setData(result);}).catch(err=>{if(!controller.signal.aborted)setError(err.message);}).finally(()=>{if(!controller.signal.aborted)setBusy(false);});
  return ()=>controller.abort();
 },[url,version,fallbackUrl]);
 return {data,error,busy,refresh:()=>setVersion(x=>x+1)};
}
export function Logo(){return <Link to="/" className="brand" aria-label="TravelMate AI home"><span className="brand-icon"><Compass size={22}/></span><span>Travel<span className="brand-mate">Mate</span><sup>AI</sup></span></Link>;}
export function PageTop({tag,title,description}:{tag?:string;title:string;description?:string}){return <header className="page-top">{tag&&<span className="eyebrow"><span/>{tag}</span>}<h1>{title}</h1>{description&&<p>{description}</p>}</header>;}
export function Loading(){const {t}=useApp();return <div className="loading" role="status"><span className="spinner"/>{t('Loading…','लोड हो रहा है…','ಲೋಡ್ ಆಗುತ್ತಿದೆ…')}</div>;}
export function ErrorBox({message}:{message?:string}){const {t}=useApp();if(!message)return null;
 const translated:Record<string,string>={
  'Sign in to continue':t('Sign in to continue','जारी रखने के लिए साइन इन करें','ಮುಂದುವರಿಯಲು ಸೈನ್ ಇನ್ ಮಾಡಿ'),
  'Incorrect email or password':t('Incorrect email or password','ईमेल या पासवर्ड गलत है','ಇಮೇಲ್ ಅಥವಾ ಪಾಸ್‌ವರ್ಡ್ ತಪ್ಪಾಗಿದೆ'),
  'Email already registered':t('Email already registered','ईमेल पहले से पंजीकृत है','ಇಮೇಲ್ ಈಗಾಗಲೇ ನೋಂದಾಯಿಸಲಾಗಿದೆ'),
  'AI service is not configured':t('AI service is not configured','AI सेवा कॉन्फ़िगर नहीं है','AI ಸೇವೆಯನ್ನು ಕಾನ್ಫಿಗರ್ ಮಾಡಲಾಗಿಲ್ಲ'),
  'Weather is temporarily unavailable':t('Weather is temporarily unavailable','मौसम की जानकारी अभी उपलब्ध नहीं है','ಹವಾಮಾನ ಮಾಹಿತಿ ತಾತ್ಕಾಲಿಕವಾಗಿ ಲಭ್ಯವಿಲ್ಲ')
 };return <div className="error-box" role="alert"><CircleAlert size={17}/>{translated[message]||message}</div>;
}
export function Gate({children}:{children:ReactNode}){const {user,loading,t}=useApp();const location=useLocation();if(loading)return <Loading/>;if(user)return children;return <div className="empty panel"><Compass size={34}/><h2>{t('Sign in to continue','जारी रखने के लिए साइन इन करें','ಮುಂದುವರಿಯಲು ಸೈನ್ ಇನ್ ಮಾಡಿ')}</h2><Link className="button primary" to={'/login?next='+encodeURIComponent(location.pathname+location.search)}>{t('Sign in','साइन इन','ಸೈನ್ ಇನ್')}</Link></div>;}
export function categoryLabel(category:string,t:Translate){
 const names:Record<string,[string,string]>={Heritage:['विरासत','ಪರಂಪರೆ'],Nature:['प्रकृति','ಪ್ರಕೃತಿ'],Mountains:['पहाड़','ಪರ್ವತಗಳು'],Beach:['समुद्र तट','ಕಡಲತೀರ'],City:['शहर','ನಗರ'],Adventure:['रोमांच','ಸಾಹಸ'],Wildlife:['वन्यजीव','ವನ್ಯಜೀವಿ'],Pilgrimage:['तीर्थ','ತೀರ್ಥಯಾತ್ರೆ']};
 const entry=names[category];return t(category,entry?.[0],entry?.[1]);
}
export function DestinationPhoto({place,hero=false}:{place:Place;hero?:boolean}){
 const photo=useRequest<{url:string;title:string;source:string}>(place.photo?null:'/destinations/'+place.id+'/photo');
 const [failed,setFailed]=useState('');
 const url=place.photo||photo.data?.url;
 if(url&&url!==failed) return <><img src={url} alt={place.photo?place.name:photo.data?.title||place.name} loading={hero?'eager':'lazy'} onError={()=>setFailed(url)}/>{hero&&photo.data?.source&&<a className="photo-credit" href={photo.data.source} target="_blank" rel="noreferrer">Photo source</a>}</>;
 return hero?null:<div className={'place-placeholder '+place.category.toLowerCase()}><Mountain size={58} strokeWidth={1}/></div>;
}
export function PlaceCard({place}:{place:Place}){
 const {t,lang,user,favoriteIds,toggleFavorite,notify}=useApp(),navigate=useNavigate();
 const saved=favoriteIds.includes(place.id);
 return <article className="place-card">
  <div className="place-media">
   <Link className="image-link" to={'/destination/'+place.id} aria-label={place.name}><DestinationPhoto place={place}/></Link>
   <span className="category-chip">{categoryLabel(place.category,t)}</span>
   <button className={'heart '+(saved?'saved':'')} aria-label={saved?t('Remove favourite','पसंदीदा से हटाएँ','ಮೆಚ್ಚಿನ ಪಟ್ಟಿಯಿಂದ ತೆಗೆದುಹಾಕಿ'):t('Save favourite','पसंदीदा में जोड़ें','ಮೆಚ್ಚಿನ ಪಟ್ಟಿಗೆ ಸೇರಿಸಿ')} aria-pressed={saved} onClick={()=>{if(!user)return navigate('/login?next='+encodeURIComponent('/destination/'+place.id));toggleFavorite(place.id).catch(e=>notify(e.message,true));}}><Heart size={18} fill={saved?'currentColor':'none'}/></button>
  </div>
  <div className="place-content"><div className="place-heading"><h3><Link to={'/destination/'+place.id}>{place.name}</Link></h3><Link className="circle-link" aria-label={place.name} to={'/destination/'+place.id}><ArrowUpRight size={18}/></Link></div>
   <p className="location-text"><MapPin size={14}/>{place.country==='India'?place.region+', India':place.country}</p>
   <p className="place-description">{place.description[lang]}</p>
   <div className="place-bottom"><span>{money(place.budget,lang)} <small>{t('/ day','/ दिन','/ ದಿನ')}</small></span><small>{place.rating?'★ '+place.rating+' · ':''}{place.duration} {t('days','दिन','ದಿನಗಳು')}</small></div>
  </div>
 </article>;
}
export function SearchBar({initial='',small=false}:{initial?:string;small?:boolean}){
 const {t}=useApp(),navigate=useNavigate();const [value,setValue]=useState(initial);
 const suggestions=useRequest<Catalog>(value.trim().length>1?'/destinations?limit=5&q='+encodeURIComponent(value):null);
 return <form className={'search-bar '+(small?'small':'')} onSubmit={e=>{e.preventDefault();navigate('/explore?q='+encodeURIComponent(value.trim()));}}>
  <Search size={21}/><input aria-label={t('Search destinations','गंतव्य खोजें','ತಾಣಗಳನ್ನು ಹುಡುಕಿ')} placeholder={t('Where do you want to go?','आप कहाँ जाना चाहते हैं?','ನೀವು ಎಲ್ಲಿಗೆ ಹೋಗಲು ಬಯಸುತ್ತೀರಿ?')} value={value} onChange={e=>setValue(e.target.value)} list="tm-places"/><datalist id="tm-places">{suggestions.data?.items.map(p=><option key={p.id} value={p.name}/>)}</datalist><button className="button primary">{t('Explore','खोजें','ಅನ್ವೇಷಿಸಿ')}</button>
 </form>;
}
export function TripCta(){const {t}=useApp();return <section className="trip-cta"><div><Sparkles size={27}/><h2>{t('The next trip is yours to make.','अगली यात्रा आपकी है।','ಮುಂದಿನ ಪ್ರವಾಸ ನಿಮ್ಮದು.')}</h2><p>{t('Pick a place and turn it into a day-by-day plan.','एक जगह चुनें और दिनवार योजना बनाएँ।','ಒಂದು ತಾಣವನ್ನು ಆಯ್ಕೆಮಾಡಿ ಮತ್ತು ದಿನವಾರು ಯೋಜನೆ ಮಾಡಿ.')}</p></div><Link className="button primary" to="/planner">{t('Plan my trip','यात्रा की योजना बनाएँ','ಪ್ರವಾಸ ಯೋಜಿಸಿ')}<ArrowDownRight size={18}/></Link></section>;}
export function readImage(file?:File):Promise<string>{
 if(!file)return Promise.resolve('');
 if(file.size>390000||!['image/jpeg','image/png','image/webp'].includes(file.type))return Promise.reject(new Error('Choose a JPG, PNG, or WebP image under 390 KB.'));
 return new Promise((resolve,reject)=>{const reader=new FileReader();reader.onload=()=>resolve(String(reader.result));reader.onerror=()=>reject(new Error('Image could not be opened'));reader.readAsDataURL(file);});
}
