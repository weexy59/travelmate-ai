import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ArrowDown, ArrowRight, ArrowUpRight, CalendarDays, Compass, Globe2, MapPin, Mountain, Sparkles, Wallet, Waves, Building2, TreePine } from 'lucide-react';
import { type Catalog, ErrorBox, Loading, PlaceCard, SearchBar, TripCta, categoryLabel, useApp, useRequest } from './core';
const modes=[['Mountains',Mountain],['Beach',Waves],['Heritage',Building2],['Nature',TreePine],['City',Globe2]] as const;
export default function Home(){
 const {t}=useApp();
 const places=useRequest<Catalog>('/destinations?limit=4');
 return <>
  <section className="hero">
   <img className="hero-photo" src="/images/dolomites.jpg" alt="Boathouse and mountain peaks at Lago di Braies in the Dolomites" fetchPriority="high"/>
   <div className="hero-shade"/>
   <motion.div className="hero-inner shell" initial={{opacity:0,y:14}} animate={{opacity:1,y:0}} transition={{duration:0.48}}>
    <span className="hero-pill"><Sparkles size={15}/>{t('Your AI travel companion','आपका AI यात्रा साथी','ನಿಮ್ಮ AI ಪ್ರವಾಸ ಸಂಗಾತಿ')}</span>
    <h1>{t('Your journey,','आपकी यात्रा,','ನಿಮ್ಮ ಪ್ರಯಾಣ,')}<br/><em>{t('your way.','आपके तरीके से।','ನಿಮ್ಮ ರೀತಿಯಲ್ಲಿ.')}</em></h1>
    <p>{t('Discover destinations. Create memories. Travel smarter with AI.','नई जगहें खोजें। यादें बनाएँ। AI के साथ समझदारी से यात्रा करें।','ತಾಣಗಳನ್ನು ಅನ್ವೇಷಿಸಿ. ನೆನಪುಗಳನ್ನು ರೂಪಿಸಿ. AI ಜೊತೆಗೆ ಸುಲಭವಾಗಿ ಪ್ರಯಾಣಿಸಿ.')}</p>
    <SearchBar/>
    <Link to="/planner" className="hero-planner"><CalendarDays size={17}/>{t('Plan my trip','यात्रा की योजना बनाएँ','ಪ್ರವಾಸ ಯೋಜಿಸಿ')}<ArrowRight size={17}/></Link>
   </motion.div>
   <div className="hero-caption"><span><MapPin size={16}/></span><div><strong>Lago di Braies</strong><small>Dolomites, Italy</small></div></div>
   <a href="#discover" aria-label={t('Discover below','नीचे खोजें','ಕೆಳಗೆ ಅನ್ವೇಷಿಸಿ')} className="hero-down"><ArrowDown size={18}/></a>
  </section>
  <section className="shell home-destinations" id="discover">
   <div className="section-intro"><div><span className="eyebrow"><span/>{t('Find your next escape','अपनी अगली मंज़िल ढूँढें','ನಿಮ್ಮ ಮುಂದಿನ ತಾಣ ಹುಡುಕಿ')}</span><h2>{t('Places worth the trip','यात्रा के लायक जगहें','ಭೇಟಿ ನೀಡಲು ಸೂಕ್ತ ತಾಣಗಳು')}</h2><p>{t('From quiet backwaters to lively city streets, find a place you’ll want to stay a little longer.','शांत बैकवॉटर से चहल-पहल भरी सड़कों तक, अपनी पसंद की जगह खोजें।','ಶಾಂತ ಹಿನ್ನೀರಿನಿಂದ ಚಟುವಟಿಕೆಯ ನಗರ ಬೀದಿಗಳವರೆಗೆ, ನಿಮ್ಮ ಮೆಚ್ಚಿನ ತಾಣ ಹುಡುಕಿ.')}</p></div><Link className="button outline" to="/explore">{t('View all destinations','सभी गंतव्य देखें','ಎಲ್ಲ ತಾಣಗಳನ್ನು ನೋಡಿ')}<ArrowUpRight size={17}/></Link></div>
   <div className="category-row">{modes.map(([name,Icon])=><Link key={name} to={'/explore?category='+name}><Icon size={17}/>{categoryLabel(name,t)}</Link>)}</div>
   <ErrorBox message={places.error}/>{places.busy&&!places.data?<div className="cards">{[0,1,2,3].map(i=><div key={i} className="skeleton"/>)}</div>:<div className="cards">{places.data?.items.map(place=><PlaceCard key={place.id} place={place}/>)}</div>}
  </section>
  <section className="home-how">
   <div className="shell"><span className="eyebrow"><span/>{t('How it works','यह कैसे काम करता है','ಇದು ಹೇಗೆ ಕೆಲಸ ಮಾಡುತ್ತದೆ')}</span><h2>{t('From “where to?” to ready to go','नई मंज़िल से पूरी तैयारी तक','ತಾಣದ ಹುಡುಕಾಟದಿಂದ ಪ್ರಯಾಣದ ಸಿದ್ಧತೆಯವರೆಗೆ')}</h2><div className="feature-grid">
    <Link to="/explore"><Compass size={24}/><h3>{t('Find a destination','मंज़िल खोजें','ತಾಣ ಹುಡುಕಿ')}</h3><p>{t('Browse cities, mountains, beaches, and more by budget and travel style.','बजट और यात्रा शैली के अनुसार शहर, पहाड़ और समुद्र तट खोजें।','ಬಜೆಟ್ ಮತ್ತು ಪ್ರವಾಸ ಶೈಲಿಯ ಪ್ರಕಾರ ನಗರಗಳು, ಪರ್ವತಗಳು ಮತ್ತು ಕಡಲತೀರಗಳನ್ನು ಹುಡುಕಿ.')}</p></Link>
    <Link to="/chat"><Sparkles size={24}/><h3>{t('Ask your travel assistant','यात्रा सहायक से पूछें','ಪ್ರವಾಸ ಸಹಾಯಕನನ್ನು ಕೇಳಿ')}</h3><p>{t('Compare ideas, get local tips, and keep the conversation for later.','विकल्पों की तुलना करें, स्थानीय सुझाव लें और बातचीत सहेजें।','ಆಯ್ಕೆಗಳನ್ನು ಹೋಲಿಸಿ, ಸ್ಥಳೀಯ ಸಲಹೆ ಪಡೆಯಿರಿ ಮತ್ತು ಸಂಭಾಷಣೆ ಉಳಿಸಿ.')}</p></Link>
    <Link to="/budget"><Wallet size={24}/><h3>{t('Know your budget','बजट जानें','ಬಜೆಟ್ ತಿಳಿಯಿರಿ')}</h3><p>{t('Estimate your costs and see where there’s room to adjust.','खर्च का अनुमान लगाएँ और देखें कहाँ बदलाव कर सकते हैं।','ವೆಚ್ಚದ ಅಂದಾಜು ಮಾಡಿ ಮತ್ತು ಎಲ್ಲಿ ಹೊಂದಿಸಬಹುದು ಎಂದು ನೋಡಿ.')}</p></Link>
   </div></div>
  </section>
  <div className="shell"><TripCta/></div>
 </>;
}
