import Feedback from './feedback';
import {useEffect,useRef,useState} from 'react';
import {Link,useNavigate,useParams} from 'react-router-dom';
import {Bot,Maximize2,MessageCircle,Mic,Pencil,Plus,Send,Sparkles,Trash2,Volume2,X} from 'lucide-react';
import {api,ErrorBox,Loading,PageTop,useApp,useRequest} from './core';
type Message={id?:number;role:'user'|'assistant';content:string};
type Chat={id:string;title:string;updated_at:string};
type Recognition={lang:string;onresult:((e:{results:ArrayLike<ArrayLike<{transcript:string}>>})=>void)|null;onerror:(()=>void)|null;onend:(()=>void)|null;start:()=>void};
type SpeechWindow=Window&{SpeechRecognition?:new()=>Recognition;webkitSpeechRecognition?:new()=>Recognition};
const speechLocales={en:'en-IN',hi:'hi-IN',kn:'kn-IN'};
export function ChatPage(){
 const {id}=useParams(),{t,user,loading}=useApp(),navigate=useNavigate();
 return <main className="shell page"><PageTop tag={t('Travel assistant','यात्रा सहायक','ಪ್ರವಾಸ ಸಹಾಯಕ')} title={t('Where should we go?','हम कहाँ जाएँ?','ನಾವು ಎಲ್ಲಿಗೆ ಹೋಗೋಣ?')} description={t('Ask for destination ideas, day-by-day plans, or ways to stay on budget.','गंतव्य, दिनवार योजना या बजट में रहने के तरीकों के बारे में पूछें।','ತಾಣಗಳ ಕಲ್ಪನೆ, ದಿನವಾರು ಯೋಜನೆ ಅಥವಾ ಬಜೆಟ್‌ನಲ್ಲಿರುವ ಮಾರ್ಗಗಳನ್ನು ಕೇಳಿ.')}/>{loading?<Loading/>:<ChatWorkspace key={user?.id||'guest'} guest={!user} id={user?id:undefined} onChange={id=>navigate(id?'/chat/'+id:'/chat',{replace:true})}/>}</main>;
}
export function FloatingChat(){
 const {t,user,loading}=useApp();const [open,setOpen]=useState(false),[id,setId]=useState<string>();
 return <div className="floating-chat no-print">{open&&<section className="chat-popover panel" aria-label="Travel assistant"><div className="popover-head"><strong><Sparkles size={18}/> {t('TravelMate assistant','TravelMate सहायक','TravelMate ಸಹಾಯಕ')}</strong><div className="inline"><Link className="icon-button" to={id?'/chat/'+id:'/chat'} onClick={()=>setOpen(false)} aria-label="Open full chat"><Maximize2 size={17}/></Link><button className="icon-button" aria-label="Close chat" onClick={()=>setOpen(false)}><X size={20}/></button></div></div>{loading?<Loading/>:<ChatWorkspace key={user?.id||'guest'} guest={!user} id={user?id:undefined} onChange={setId} compact/>}</section>}
 <button className="chat-fab" aria-label={open?t('Close travel assistant','यात्रा सहायक बंद करें','ಪ್ರವಾಸ ಸಹಾಯಕ ಮುಚ್ಚಿ'):t('Open travel assistant','यात्रा सहायक खोलें','ಪ್ರವಾಸ ಸಹಾಯಕ ತೆರೆಯಿರಿ')} aria-expanded={open} onClick={()=>setOpen(x=>!x)}>{open?<X size={23}/>:<MessageCircle size={23}/>}<span>AI</span></button></div>;
}
function ChatWorkspace({id,onChange,compact=false,guest=false}:{id?:string;onChange:(id?:string)=>void;compact?:boolean;guest?:boolean}){
 const {t,lang,config}=useApp();
 const list=useRequest<Chat[]>(guest?null:'/chats'),history=useRequest<Chat&{messages:Message[]}>(id?'/chats/'+id:null);
 const [messages,setMessages]=useState<Message[]>([]),[input,setInput]=useState(''),[busy,setBusy]=useState(false),[error,setError]=useState(''),[showHistory,setShowHistory]=useState(!compact),[listening,setListening]=useState(false);
 const thread=useRef<HTMLDivElement>(null),current=useRef<string|undefined>(id);
 const recognition=window as SpeechWindow, Voice=recognition.SpeechRecognition||recognition.webkitSpeechRecognition;
 useEffect(()=>{current.current=id;if(!busy&&!guest&&history.data?.id===id&&history.data)setMessages(history.data.messages);},[id,history.data,busy,guest]);
 useEffect(()=>{thread.current?.scrollTo(0,thread.current.scrollHeight);},[messages]);
 function select(id?:string){if(busy)return;setError('');setMessages([]);setInput('');onChange(id);if(compact)setShowHistory(false);}
 async function send(content:string){
  const message=content.trim();if(!message||busy)return;
  setBusy(true);setError('');setInput('');
  let target=id, optimistic=false;
  try{
   if(guest){
    setMessages(previous=>[...previous,{role:'user',content:message},{role:'assistant',content:''}]);
    optimistic=true;
    const result=await api<{answer:string}>('/travel-guide','POST',{message,language:lang});
    setMessages(previous=>[...previous.slice(0,-1),{role:'assistant',content:result.answer}]);
    return;
   }
   if(!target){
    target=(await api<{id:string}>('/chats','POST',{title:message.slice(0,76)})).id;
    current.current=target;onChange(target);list.refresh();
   }
   setMessages(x=>[...x,{role:'user',content:message},{role:'assistant',content:''}]);optimistic=true;
   const response=await fetch('/api/chats/'+target+'/messages',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({message,language:lang})});
   if(!response.ok||!response.body){const data=await response.json().catch(()=>({}));throw new Error(data.error||'Could not generate a reply');}
   const reader=response.body.getReader(),decoder=new TextDecoder();
   let buffer='',finished=false;
   for(;;){
    const {value,done}=await reader.read();
    if(done)break;
    buffer+=decoder.decode(value,{stream:true});
    const lines=buffer.split('\n');buffer=lines.pop()||'';
    for(const line of lines){
     if(!line)continue;
     const chunk=JSON.parse(line) as {type:string;content:string};
     if(chunk.type==='error')throw new Error(chunk.content);
     if(chunk.type==='delta'&&current.current===target)setMessages(x=>x.map((m,i)=>i===x.length-1?{...m,content:m.content+chunk.content}:m));
     if(chunk.type==='done')finished=true;
    }
   }
   if(!finished)throw new Error('The reply was interrupted. Please try again.');
  }catch(e){setError((e as Error).message);if(optimistic)setMessages(x=>x.filter(m=>m.content));setInput(message);}
  finally{setBusy(false);history.refresh();list.refresh();}
 }
 async function rename(chat:Chat){
  const title=window.prompt(t('Rename conversation','बातचीत का नाम बदलें','ಸಂಭಾಷಣೆಯ ಹೆಸರನ್ನು ಬದಲಿಸಿ'),chat.title)?.trim();
  if(!title)return;
  try{await api('/chats/'+chat.id,'PATCH',{title});list.refresh();}catch(e){setError((e as Error).message);}
 }
 async function remove(chat:Chat){
  if(!window.confirm(t('Delete this conversation?','यह बातचीत हटाएँ?','ಈ ಸಂಭಾಷಣೆಯನ್ನು ಅಳಿಸಬೇಕೇ?')))return;
  try{await api('/chats/'+chat.id,'DELETE');if(id===chat.id)select();list.refresh();}catch(e){setError((e as Error).message);}
 }
 function dictate(){if(!Voice)return;try{const voice=new Voice();voice.lang=speechLocales[lang];voice.onresult=e=>setInput(x=>(x+' '+e.results[0][0].transcript).trim());voice.onend=()=>setListening(false);voice.onerror=()=>{setListening(false);setError(t('Microphone input is unavailable','माइक्रोफ़ोन इनपुट उपलब्ध नहीं है','ಮೈಕ್ರೊಫೋನ್ ಇನ್‌ಪುಟ್ ಲಭ್ಯವಿಲ್ಲ'));};voice.start();setListening(true);}catch{setListening(false);}}
 function speak(content:string){if(!window.speechSynthesis)return;const utterance=new SpeechSynthesisUtterance(content);utterance.lang=speechLocales[lang];window.speechSynthesis.cancel();window.speechSynthesis.speak(utterance);}
 const suggestions=[t('Plan 5 days in Manali under ₹15,000','₹15,000 में मनाली की 5 दिन की यात्रा बनाएँ','₹15,000 ಒಳಗೆ ಮನಾಲಿಗೆ 5 ದಿನಗಳ ಯೋಜನೆ ಮಾಡಿ'),t('Find a quiet weekend in Kerala','केरल में शांत सप्ताहांत खोजें','ಕೇರಳದಲ್ಲಿ ಶಾಂತ ವಾರಾಂತ್ಯ ಹುಡುಕಿ'),t('Suggest a 3-day itinerary for Goa','गोवा के लिए 3 दिन की योजना सुझाएँ','ಗೋವಾಕ್ಕೆ 3 ದಿನಗಳ ಯೋಜನೆ ಸೂಚಿಸಿ')];
 return <div className={'chat-workspace '+(compact?'compact':'panel')+(showHistory&&!guest?' with-history':'')}>
 {showHistory&&!guest&&<aside className="chat-sidebar"><button className="button primary" disabled={busy} onClick={()=>select()}><Plus size={18}/>{t('New chat','नई चैट','ಹೊಸ ಚಾಟ್')}</button><h3>{t('Conversations','बातचीत','ಸಂಭಾಷಣೆಗಳು')}</h3><ErrorBox message={list.error}/>{list.data?.map(chat=><div className={'chat-list-row '+(id===chat.id?'active':'')} key={chat.id}><button className="chat-title" onClick={()=>select(chat.id)} title={chat.title}>{chat.title}</button><button className="icon-button" disabled={busy} onClick={()=>rename(chat)} aria-label="Rename chat"><Pencil size={13}/></button><button className="icon-button" disabled={busy} onClick={()=>remove(chat)} aria-label="Delete chat"><Trash2 size={13}/></button></div>)}</aside>}
 <div className="chat-body">{(guest||!config.ai)&&<p className="detail-panel">Catalog guide · {guest?<Link to="/login?next=/chat">Sign in to save conversations</Link>:t('Destination advice from the TravelMate catalog')}</p>}<div className="chat-toolbar">{!guest&&<button className="button plain" onClick={()=>setShowHistory(x=>!x)} aria-expanded={showHistory}>{t('Chat history','चैट का इतिहास','ಚಾಟ್ ಇತಿಹಾಸ')}</button>}<button className="button plain" disabled={busy} onClick={()=>select()}><Plus size={16}/>{t('New chat','नई चैट','ಹೊಸ ಚಾಟ್')}</button></div><div className="messages" ref={thread} aria-live="polite">
 {!messages.length&&<div className="empty chat-empty"><span className="brand-icon"><Sparkles size={24}/></span><h2>{t('Let’s plan something good.','आइए कुछ अच्छा प्लान करें।','ಒಳ್ಳೆಯ ಪ್ರವಾಸವೊಂದನ್ನು ಯೋಜಿಸೋಣ.')}</h2><div className="suggestions">{suggestions.map(x=><button className="button outline" disabled={busy} key={x} onClick={()=>send(x)}>{x}</button>)}</div></div>}
 {messages.map((m,i)=><div className={'message '+m.role} key={m.id??i}>{m.content||<span className="typing">{t('Thinking…','सोच रहा है…','ಯೋಚಿಸಲಾಗುತ್ತಿದೆ…')}</span>}{m.role==='assistant'&&m.content&&<button className="icon-button" aria-label="Read reply aloud" onClick={()=>speak(m.content)}><Volume2 size={16}/></button>}</div>)}</div>
 {!busy&&messages.some(m=>m.role==='assistant'&&m.content)&&<div className="detail-panel"><Feedback key={messages.length} area="assistant"/></div>}
 <ErrorBox message={error||(id?history.error:'')}/>
 <form className="chat-compose" onSubmit={e=>{e.preventDefault();send(input);}}><textarea placeholder={t('Ask about your next trip…','अपनी अगली यात्रा के बारे में पूछें…','ನಿಮ್ಮ ಮುಂದಿನ ಪ್ರವಾಸದ ಬಗ್ಗೆ ಕೇಳಿ…')} aria-label="Message" rows={1} maxLength={4000} value={input} onChange={e=>setInput(e.target.value)} onKeyDown={e=>{if(e.key==='Enter'&&!e.shiftKey){e.preventDefault();send(input);}}}/>{Voice&&<button type="button" className="icon-button" disabled={listening} aria-label="Use microphone" onClick={dictate}><Mic size={19}/></button>}<button className="button primary" aria-label="Send message" disabled={busy||!input.trim()}><Send size={18}/></button></form></div></div>;
}
