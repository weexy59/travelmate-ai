import {useState,type FormEvent} from 'react';
import {Link} from 'react-router-dom';
import {api,ErrorBox,Loading,PageTop,useApp,useRequest,type Place} from './core';
type AdminData={stats:Record<string,number>;users:{id:string;name:string;email:string;active:boolean;admin:boolean}[];reviews:{id:string;name:string;body:string;rating:number;status:string;reported:boolean}[];destinations:{id:string;name:string;active:boolean;data:Place}[];hotels:Listing[];restaurants:Listing[]};
type Listing={id:string;name:string;destination_id:string;data:{type:string;price:number;rating:number;details:string;photo?:string;booking?:string}};
type FeedbackEntry={id:string;area:string;rating:number;comment:string;created_at:string};
type Table='feedback'|'destinations'|'hotels'|'restaurants'|'users'|'reviews';
const blank={name:'',country:'India',region:'',category:'Nature',lat:0,lon:0,budget:2500,months:'',attractions:[],food:'',festival:'',photo:null,description:{en:'',hi:'',kn:''},duration:3,climate:'Varied',adventure:'Low',family:true,couple:true,solo:true,popularity:40};
export default function Admin(){
 const {user,loading,t}=useApp();
 return <main className="shell page"><PageTop title={t('Admin dashboard','एडमिन डैशबोर्ड','ನಿರ್ವಾಹಕರ ಡ್ಯಾಶ್‌ಬೋರ್ಡ್')}/>{loading?<Loading/>:user?.admin?<AdminContent/>:<div className="empty panel"><h2>{t('Admin access required','एडमिन पहुँच आवश्यक','ನಿರ್ವಾಹಕರ ಪ್ರವೇಶ ಅಗತ್ಯ')}</h2><Link className="button primary" to="/admin/login">{t('Admin sign in','एडमिन साइन इन','ನಿರ್ವಾಹಕರ ಸೈನ್ ಇನ್')}</Link></div>}</main>;
}
function AdminContent(){
 const {notify,t}=useApp();const data=useRequest<AdminData>('/admin');
 const [tab,setTab]=useState<Table>('destinations'),[edit,setEdit]=useState<string|null>(null),[error,setError]=useState('');
 const d=data.data;
 const feedback=useRequest<FeedbackEntry[]>(tab==='feedback'?'/admin/feedback':null);
 async function change(path:string,method:string,body?:unknown){setError('');try{await api('/admin'+path,method,body);data.refresh();setEdit(null);notify(t('Admin change saved','एडमिन बदलाव सहेजा गया','ನಿರ್ವಾಹಕರ ಬದಲಾವಣೆ ಉಳಿಸಲಾಗಿದೆ'));}catch(e){setError((e as Error).message);}}
 function submit(e:FormEvent<HTMLFormElement>){
  e.preventDefault();const form=new FormData(e.currentTarget);
  try{
   if(tab==='destinations'){
    const values=Object.fromEntries(form);
    const original=d?.destinations.find(x=>x.id===edit)?.data||blank;
    const place={...original,name:values.name,country:values.country,region:values.region,category:values.category,lat:+values.lat,lon:+values.lon,budget:+values.budget,months:values.months,attractions:String(values.attractions).split(';').map(s=>s.trim()).filter(Boolean),food:values.food,festival:values.festival,photo:values.photo||null,description:{en:values.en,hi:values.hi,kn:values.kn}};
    change('/destinations'+(edit?'/'+edit:''),edit?'PATCH':'POST',place);
   }else if(tab==='hotels'||tab==='restaurants'){
    const {id,...other}=Object.fromEntries(form);
    change('/listings/'+tab+'/'+encodeURIComponent(String(id)),'PUT',{...other,price:+other.price,rating:+other.rating});
   }
  }catch(e){setError((e as Error).message);}
 }
 const record=d?.destinations.find(x=>x.id===edit)?.data||blank;
 const listings=tab==='hotels'||tab==='restaurants'?d?.[tab]:undefined;
 const listing=listings?.find(x=>x.id===edit);
 return <><ErrorBox message={error||data.error}/>{data.busy&&!d&&<Loading/>}{d&&<><div className="stats-grid">{Object.entries(d.stats).map(([key,value])=><div className="panel stat" key={key}><strong>{value}</strong><span>{key}</span></div>)}</div><div className="tabs">{(['destinations','hotels','restaurants','users','reviews','feedback'] as const).map(key=><button key={key} className={tab===key?'active':''} onClick={()=>{setTab(key);setEdit(null);}}>{key}</button>)}</div>
 {tab==='feedback'&&<section className="panel detail-panel admin-list">
  <h2>Recent product feedback</h2><ErrorBox message={feedback.error}/>
  {feedback.busy&&<Loading/>}{feedback.data?.length===0&&<p>No feedback yet.</p>}
  {feedback.data?.map(entry=><article className="list-row" key={entry.id}><div><strong>{entry.area} · {entry.rating}/5</strong><p>{entry.comment}</p></div><time dateTime={entry.created_at}>{new Date(entry.created_at).toLocaleDateString()}</time></article>)}
 </section>}
 {tab==='users'&&<section className="panel detail-panel admin-list">{d.users.map(u=><div className="list-row" key={u.id}><div><strong>{u.name}</strong><p>{u.email} · {u.admin?'Admin':u.active?'Active':'Suspended'}</p></div>{!u.admin&&<button className="button outline" onClick={()=>change('/users/'+u.id,'PATCH',{active:!u.active})}>{u.active?'Suspend':'Restore'}</button>}</div>)}</section>}
 {tab==='reviews'&&<section className="panel detail-panel admin-list">{!d.reviews.length&&<p>No reviews yet.</p>}{d.reviews.map(r=><div className="list-row wrap" key={r.id}><div><strong>{r.name} · {r.rating}/5 · {r.status}{r.reported?' · Reported':''}</strong><p>{r.body}</p></div><div className="inline"><button className="button outline" onClick={()=>change('/reviews/'+r.id,'PATCH',{status:'published'})}>Publish</button><button className="button outline" onClick={()=>change('/reviews/'+r.id,'PATCH',{status:'rejected'})}>Reject</button></div></div>)}</section>}
 {(tab==='destinations'||listings)&&<div className="detail-grid"><section className="panel detail-panel admin-list"><h2>{tab}</h2><button className="button primary" onClick={()=>setEdit(null)}>New entry</button>{tab==='destinations'?d.destinations.map(x=><div className="list-row" key={x.id}><strong>{x.name}</strong><div className="inline"><button className="button plain" onClick={()=>setEdit(x.id)}>Edit</button><button className="button plain" onClick={()=>x.active?change('/destinations/'+x.id,'DELETE'):change('/destinations/'+x.id,'PATCH',{active:true})}>{x.active?'Archive':'Restore'}</button></div></div>):listings?.map(x=><div className="list-row" key={x.id}><strong>{x.name}</strong><div className="inline"><button className="button plain" onClick={()=>setEdit(x.id)}>Edit</button><button className="button plain" onClick={()=>{if(window.confirm('Delete this listing?'))change('/listings/'+tab+'/'+x.id,'DELETE');}}>Delete</button></div></div>)}</section>
 <form className="panel detail-panel stack" onSubmit={submit} key={tab+edit}><h2>{edit?'Edit entry':'Add entry'}</h2>{tab==='destinations'?<>
 <div className="form-grid">{(['name','country','region','lat','lon','budget','months','food','festival','photo'] as const).map(k=><label key={k}>{k}<input name={k} defaultValue={record[k]??''} required={k!=='photo'}/></label>)}<label>Category<select name="category" defaultValue={record.category}>{['Heritage','Nature','Mountains','Beach','City','Adventure','Wildlife','Pilgrimage'].map(x=><option key={x}>{x}</option>)}</select></label><label>Attractions (separate with semicolons)<input name="attractions" defaultValue={record.attractions.join('; ')} required/></label></div>
 {(['en','hi','kn'] as const).map(x=><label key={x}>Description ({x})<textarea name={x} defaultValue={record.description[x]} required/></label>)}</>:<div className="form-grid">
 <label>ID<input name="id" defaultValue={listing?.id} readOnly={!!listing} pattern="[a-z0-9-]+" required/></label><label>Name<input name="name" defaultValue={listing?.name} required/></label><label>Destination<select name="destination_id" defaultValue={listing?.destination_id} required><option value="">Select a destination</option>{d.destinations.map(p=><option key={p.id} value={p.id}>{p.name}</option>)}</select></label>
 {(['type','price','rating','details','photo','booking'] as const).map(k=><label key={k}>{k}<input name={k} type={k==='price'||k==='rating'?'number':'text'} min={0} max={k==='rating'?5:undefined} step="any" defaultValue={listing?.data[k]} required={!['photo','booking'].includes(k)}/></label>)}</div>}<button className="button primary">Save entry</button></form></div>}</>}</>;
}
