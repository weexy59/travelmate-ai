import {Component,lazy,Suspense,useEffect,useState,type ReactNode} from 'react';
import {createRoot} from 'react-dom/client';
import {BrowserRouter, Link, NavLink, Route, Routes, useLocation, useNavigate} from 'react-router-dom';
import {ChevronDown, Globe2, LogOut, Menu, Moon, Sun, UserRound, X} from 'lucide-react';
import {AppProvider,api,Loading,Logo,PageTop,useApp,type Lang} from './core';
import Home from './home';

import {ChatPage,FloatingChat} from './chat';
import './style.css';

const Explore=lazy(()=>import('./explore').then(m=>({default:m.Explore})));
const Destination=lazy(()=>import('./explore').then(m=>({default:m.Destination})));
const Stays=lazy(()=>import('./explore').then(m=>({default:m.Stays})));
const Planner=lazy(()=>import('./planner').then(m=>({default:m.Planner})));
const Budget=lazy(()=>import('./planner').then(m=>({default:m.Budget})));
const TripPage=lazy(()=>import('./planner').then(m=>({default:m.TripPage})));
const Login=lazy(()=>import('./account').then(m=>({default:m.Login})));
const AccountAction=lazy(()=>import('./account').then(m=>({default:m.AccountAction})));
const Dashboard=lazy(()=>import('./account').then(m=>({default:m.Dashboard})));
const Admin=lazy(()=>import('./admin'));
function ScrollReset(){const {pathname}=useLocation();useEffect(()=>{window.scrollTo(0,0);},[pathname]);return null;}

function Navigation(){
 const {user,t,lang,setLanguage,reload,notify}=useApp(),navigate=useNavigate(),location=useLocation();
 const [dark,setDark]=useState(()=>localStorage.getItem('tm-theme')==='dark'),[mobile,setMobile]=useState(false),[account,setAccount]=useState(false);
 useEffect(()=>{document.documentElement.dataset.theme=dark?'dark':'light';localStorage.setItem('tm-theme',dark?'dark':'light');},[dark]);
 useEffect(()=>{setMobile(false);setAccount(false);},[location.pathname]);
 const links=[['/explore',t('Explore','खोजें','ಅನ್ವೇಷಿಸಿ')],['/planner',t('Trip planner','यात्रा योजना','ಪ್ರವಾಸ ಯೋಜಕ')],['/budget',t('Budget','बजट','ಬಜೆಟ್')],['/stays',t('Stays & food','ठहरना और खाना','ವಸತಿ ಮತ್ತು ಆಹಾರ')],['/chat',t('AI assistant','AI सहायक','AI ಸಹಾಯಕ')]];
 async function logout(){
  if(!window.confirm(t('Sign out of TravelMate?','TravelMate से साइन आउट करें?','TravelMate ನಿಂದ ಸೈನ್ ಔಟ್ ಮಾಡಬೇಕೇ?')))return;
  try{await api('/auth/logout','POST');await reload();navigate('/');notify(t('Signed out','साइन आउट हो गया','ಸೈನ್ ಔಟ್ ಆಗಿದೆ'));}catch(e){notify((e as Error).message,true);}
 }
 return <header className="topbar no-print"><div className="shell nav-shell"><Logo/><nav className={mobile?'nav-links open':'nav-links'} aria-label="Main navigation">{links.map(([url,name])=><NavLink to={url} key={url}>{name}</NavLink>)}</nav><div className="nav-actions"><label className="language-select" title={t('Language','भाषा','ಭಾಷೆ')}><Globe2 size={17}/><select aria-label={t('Language','भाषा','ಭಾಷೆ')} value={lang} onChange={e=>setLanguage(e.target.value as Lang)}><option value="en">EN</option><option value="hi">हिन्दी</option><option value="kn">ಕನ್ನಡ</option></select><ChevronDown size={13}/></label><button className="icon-button theme-toggle" aria-label={dark?t('Light mode','लाइट मोड','ಬೆಳಕಿನ ಮೋಡ್'):t('Dark mode','डार्क मोड','ಡಾರ್ಕ್ ಮೋಡ್')} onClick={()=>setDark(x=>!x)}>{dark?<Sun size={18}/>:<Moon size={18}/>}</button>
 {user?<div className="account-menu"><button className="button outline" aria-expanded={account} aria-label="Account menu" onClick={()=>setAccount(x=>!x)}>{user.photo?<img className="nav-avatar" src={user.photo} alt=""/>:<UserRound size={18}/>}<ChevronDown size={13}/></button>{account&&<div className="panel account-dropdown"><Link to="/dashboard" onClick={()=>setAccount(false)}>{t('Dashboard','डैशबोर्ड','ಡ್ಯಾಶ್‌ಬೋರ್ಡ್')}</Link>{user.admin&&<Link to="/admin" onClick={()=>setAccount(false)}>{t('Admin','एडमिन','ನಿರ್ವಾಹಕರು')}</Link>}<button onClick={logout}><LogOut size={16}/>{t('Sign out','साइन आउट','ಸೈನ್ ಔಟ್')}</button></div>}</div>:<Link className="button primary nav-sign-in" to="/login">{t('Sign in','साइन इन','ಸೈನ್ ಇನ್')}</Link>}<button className="icon-button mobile-trigger" aria-label="Toggle navigation" aria-expanded={mobile} onClick={()=>setMobile(x=>!x)}>{mobile?<X size={23}/>:<Menu size={23}/>}</button></div></div></header>;
}
function Footer(){
 const {t}=useApp();
 return <footer className="footer no-print"><div className="shell footer-inner"><div><Logo/><p>{t('Personalized tools for your next trip.','आपकी अगली यात्रा के लिए व्यक्तिगत उपकरण।','ನಿಮ್ಮ ಮುಂದಿನ ಪ್ರವಾಸಕ್ಕೆ ವೈಯಕ್ತಿಕ ಸಾಧನಗಳು.')}</p></div><nav aria-label="Footer navigation"><Link to="/explore">{t('Explore','खोजें','ಅನ್ವೇಷಿಸಿ')}</Link><Link to="/planner">{t('Trip planner','यात्रा योजना','ಪ್ರವಾಸ ಯೋಜಕ')}</Link><Link to="/chat">{t('AI assistant','AI सहायक','AI ಸಹಾಯಕ')}</Link><Link to="/admin/login">{t('Admin sign in','एडमिन साइन इन','ನಿರ್ವಾಹಕರ ಸೈನ್ ಇನ್')}</Link></nav></div><div className="shell footer-bottom">© {new Date().getFullYear()} TravelMate AI</div></footer>;
}
function Missing(){const{t}=useApp();return <main className="shell page"><PageTop title={t('Page not found','पृष्ठ नहीं मिला','ಪುಟ ಕಂಡುಬಂದಿಲ್ಲ')}/><Link className="button primary" to="/">{t('Go home','होम पर जाएँ','ಮುಖಪುಟಕ್ಕೆ ಹೋಗಿ')}</Link></main>;}
class PageBoundary extends Component<{children:ReactNode;resetKey?:string},{failed:boolean}> {
 state={failed:false};
 static getDerivedStateFromError(){return {failed:true};}
 componentDidUpdate(previous:Readonly<{resetKey?:string}>){
  if(this.state.failed&&previous.resetKey!==this.props.resetKey) this.setState({failed:false});
 }
 render(){
  if(!this.state.failed) return this.props.children;
  return <main className="shell page"><h1>This page couldn’t load</h1><p>Refresh to get the latest version of TravelMate AI.</p><button className="button primary" onClick={()=>window.location.reload()}>Reload page</button></main>;
 }
}
function App(){
 const location=useLocation();
 return <><ScrollReset/><Navigation/><PageBoundary resetKey={location.pathname}><Suspense fallback={<Loading/>}><Routes>
  <Route path="/" element={<main><Home/></main>}/><Route path="/explore" element={<Explore/>}/><Route path="/destination/:id" element={<Destination/>}/><Route path="/stays" element={<Stays/>}/><Route path="/planner" element={<Planner/>}/><Route path="/budget" element={<Budget/>}/><Route path="/trip/:id" element={<TripPage/>}/><Route path="/chat/:id?" element={<ChatPage/>}/>
  <Route path="/login" element={<Login key="login"/>}/><Route path="/signup" element={<Login signup key="signup"/>}/><Route path="/account/:action" element={<AccountAction key={location.pathname}/>}/><Route path="/dashboard" element={<Dashboard/>}/><Route path="/admin/login" element={<Login admin key="admin"/>}/><Route path="/admin" element={<Admin/>}/><Route path="*" element={<Missing/>}/>
 </Routes></Suspense></PageBoundary><Footer/>{!location.pathname.startsWith('/chat')&&<FloatingChat/>}</>;
}
createRoot(document.getElementById('root')!).render(<PageBoundary><BrowserRouter><AppProvider><App/></AppProvider></BrowserRouter></PageBoundary>);
