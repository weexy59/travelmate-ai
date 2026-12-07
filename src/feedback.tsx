import {useRef,useState,type FormEvent} from 'react';
import {api,ErrorBox,useApp} from './core';

export default function Feedback({area}:{area:'itinerary'|'assistant'}){
 const {t}=useApp();
 const submission=useRef<string>(undefined);
 const [open,setOpen]=useState(false),[pending,setPending]=useState(false),[sent,setSent]=useState(false),[error,setError]=useState('');
 async function submit(event:FormEvent<HTMLFormElement>){
  event.preventDefault();
  if(pending||sent)return;
  const form=new FormData(event.currentTarget);
  setPending(true);setError('');
  try{
   submission.current??=crypto.randomUUID();
   await api('/feedback','POST',{id:submission.current,area,rating:Number(form.get('rating')),comment:String(form.get('comment')||'')});
   setSent(true);
  }catch(error){setError((error as Error).message);}
  finally{setPending(false);}
 }
 if(sent)return <p role="status" className="no-print">{t('Thanks for your feedback.','आपकी प्रतिक्रिया के लिए धन्यवाद।','ನಿಮ್ಮ ಪ್ರತಿಕ್ರಿಯೆಗೆ ಧನ್ಯವಾದಗಳು.')}</p>;
 return <div className="no-print">
  <button type="button" className="button outline" aria-expanded={open} onClick={()=>setOpen(!open)}>{t('Give feedback','प्रतिक्रिया दें','ಪ್ರತಿಕ್ರಿಯೆ ನೀಡಿ')}</button>
  {open&&<form className="stack" onSubmit={submit}>
   <label>{t('How helpful was this?','यह कितना उपयोगी था?','ಇದು ಎಷ್ಟು ಉಪಯುಕ್ತವಾಗಿತ್ತು?')}
    <select name="rating" defaultValue="" required>
     <option value="" disabled>{t('Choose a rating','रेटिंग चुनें','ರೇಟಿಂಗ್ ಆಯ್ಕೆಮಾಡಿ')}</option>
     {[5,4,3,2,1].map(value=><option key={value} value={value}>{value}/5</option>)}
    </select>
   </label>
   <label>{t('What could be better? (optional)','क्या बेहतर हो सकता है? (वैकल्पिक)','ಏನು ಸುಧಾರಿಸಬಹುದು? (ಐಚ್ಛಿಕ)')}
    <textarea name="comment" maxLength={1000} rows={3}/>
   </label>
   <ErrorBox message={error}/>
   <button className="button primary" disabled={pending}>{t('Send feedback','प्रतिक्रिया भेजें','ಪ್ರತಿಕ್ರಿಯೆ ಕಳುಹಿಸಿ')}</button>
  </form>}
 </div>;
}
