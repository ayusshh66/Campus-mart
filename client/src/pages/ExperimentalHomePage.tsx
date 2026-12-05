import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { api, type Product } from '../services/api';
import { SmoothInput } from '../components/motion/SmoothInput';
import { BrandName } from '../components/BrandName';
import { Actions, Scrapbook, Showcase, Workflow } from './experimental/JourneyScenes';
import { Courier, Parcel } from './experimental/PackageArt';
import WorkflowHoverPreview from './experimental/WorkflowHoverPreview';
import { animateJourney, animateListings } from './experimental/animateJourney';
import { animateParcelLife } from './experimental/parcelLife';
import './experimental/journey.css';

const wave = 'M-500 82 Q-375 16 -250 82T0 82T250 82T500 82T750 82T1000 82T1250 82T1500 82T1750 82T2000 82';
export default function ExperimentalHomePage() {
  const root = useRef<HTMLDivElement>(null);
  const skip = useRef<() => void>();
  const navigate = useNavigate();
  const { selectedCollegeId } = useAuth();
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    let active = true;
    setLoading(true);
    api.getProducts(selectedCollegeId || undefined).then(({data}) => {
      if (active) setProducts(data.slice(0,4));
    }).catch(() => { if (active) setProducts([]); }).finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [selectedCollegeId]);
  useLayoutEffect(() => animateJourney(root.current!, skip), []);
  useLayoutEffect(() => animateParcelLife(root.current!), []);
  useLayoutEffect(() => animateListings(root.current!), [products, loading]);
  return <div className="xp" ref={root}>
    <div className="xp-intro"><i/><i/><i/><svg aria-hidden="true" viewBox="0 0 400 140"><g fill="none" stroke="currentColor" strokeWidth="2"><path d="m22 75 29-53 14 62Zm15-9 12-22 6 25Z"/><path d="m323 75 37-25 6 8-37 25-10 2Z"/><circle cx="290" cy="32" r="8"/><path d="m86 108 6-8 5 8 8-5"/></g></svg><strong><BrandName /></strong><button onClick={() => skip.current?.()}>Skip intro</button></div>
    <section className="xp-hero xp-panel"><div className="xp-hero-copy"><h1 aria-label="Good gear. Great finds.">
      {['GOOD GEAR.','GREAT FINDS.'].map(line=><span className="xp-line" aria-hidden="true" key={line}>{Array.from(line).map((l,i)=><i key={i}>{l===' '?'\u00a0':l}</i>)}</span>)}</h1>
      <p>Pre-loved engineering essentials, passed from one student to the next.</p>
      <form role="search" onSubmit={e=>{e.preventDefault();const q=String(new FormData(e.currentTarget).get('q')||'').trim();navigate(q?'/buy?search='+encodeURIComponent(q):'/buy');}}>
        <SmoothInput name="q" aria-label="Search the campus catalog" placeholder="Search calculators, books, gear…"/><button type="submit" aria-label="Search">→</button>
      </form><Actions/></div><div className="xp-art"><Parcel/></div>
    </section>
    <Scrapbook product={products.find(p=>/calculator|book/i.test(p.name))}/>
    <div className="xp-ribbon" aria-hidden="true"><svg viewBox="0 0 1000 164" preserveAspectRatio="xMidYMid slice">
      <defs><path id="xp-wave" d={wave}/><clipPath id="xp-unroll"><rect className="xp-unroll" x="-500" y="0" width="2500" height="164"/></clipPath></defs>
      <g clipPath="url(#xp-unroll)"><use href="#xp-wave" stroke="#173f2a" strokeWidth="59" fill="none"/><use href="#xp-wave" stroke="#c6de41" strokeWidth="54" fill="none"/>
      <text dy="7"><textPath href="#xp-wave" startOffset="0">{'BUY SMART  ✳  SELL EASY  ↗  VERIFIED CAMPUS HANDOVERS  ✳  PRE-LOVED GEAR  ↗  '.repeat(7)}</textPath></text></g></svg></div>
    <Workflow />

<WorkflowHoverPreview rootRef={root} />

<Showcase products={products} loading={loading} />
    <section className="xp-end xp-panel"><div className="xp-exchange" aria-hidden="true"><div className="xp-sender-slot"><div className="xp-traveller"><Courier/></div></div><div className="xp-receiver-slot"><Courier receiver/><div className="xp-celebrate-bubble" role="presentation"><span>Thanks!</span></div><svg className="xp-celebrate-sparkles" viewBox="0 0 120 72" aria-hidden="true"><path className="xp-sparkle" d="M22 36l2.5-6.5L31 27l-6.5-2.5L22 18l-2.5 6.5L13 27l6.5 2.5Z" fill="#f7cd76" stroke="#20362d" strokeWidth="1.5" strokeLinejoin="round"/><path className="xp-sparkle" d="M98 30l2-5 5-2-5-2-2-5-2 5-5 2 5 2Z" fill="#c6de41" stroke="#20362d" strokeWidth="1.4" strokeLinejoin="round"/><path className="xp-sparkle" d="M60 15l1.8-4.2L66 9l-4.2-1.8L60 3l-1.8 4.2L54 9l4.2 1.8Z" fill="#fff9e8" stroke="#20362d" strokeWidth="1.3" strokeLinejoin="round"/></svg></div></div>
      <h2 aria-label="KampusMart">{Array.from('KAMPUSMART').map((l,i)=><i aria-hidden="true" key={i} className={i === 5 ? 'text-[#E8CE80] dark:text-[#C6DE41]' : undefined}>{l}</i>)}</h2>
      <Actions/><Link to="/">Return to the original homepage ↗</Link>
    </section>
    <div className="xp-route" aria-hidden="true"><svg preserveAspectRatio="none"><path className="xp-trail"/></svg></div>
  </div>;
}
