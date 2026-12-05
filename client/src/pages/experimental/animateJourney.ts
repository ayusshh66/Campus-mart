/* Adapted from Huggo Tape Template by kedhareswer, MIT. See LICENSE.txt. */
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import type { MutableRefObject } from 'react';

gsap.registerPlugin(ScrollTrigger);
const motion = '(prefers-reduced-motion: no-preference)';
const clamp01 = (v:number) => Math.max(0,Math.min(1,v));
const smooth = (v:number) => v*v*(3-2*v);

// Use the illustration's own coordinate system for every joint. Native SVG rotations
// compose down the limb without GSAP rebasing the pivot against the group's bounds.
function poseLeg(leg:Element, knee:Element, ankle:Element, phase:number, stride:number) {
  const hipAngle=22*Math.sin(phase)*stride;
  const kneeAngle=30*Math.max(0,Math.cos(phase))*stride;
  const soleAngle=7*Math.sin(phase)*stride;
  leg.setAttribute('transform',`rotate(${hipAngle} 33 59)`);
  knee.setAttribute('transform',`rotate(${kneeAngle} 32 73)`);
  ankle.setAttribute('transform',`rotate(${soleAngle-hipAngle-kneeAngle} 33 87)`);
  const radians=Math.PI/180;
  const hip=hipAngle*radians, shin=(hipAngle+kneeAngle)*radians, sole=soleAngle*radians;
  // Project the two ends of the sneaker sole through hip, knee and ankle.
  const ankleY=59-Math.sin(hip)+14*Math.cos(hip)+Math.sin(shin)+14*Math.cos(shin);
  return ankleY+7*Math.cos(sole)+Math.max(-6*Math.sin(sole),15*Math.sin(sole));
}

function poseCrouch(leg:Element, knee:Element, ankle:Element, bend:number) {
  const hipAngle=-26*bend;
  const kneeAngle=52*bend;
  leg.setAttribute('transform',`rotate(${hipAngle} 33 59)`);
  knee.setAttribute('transform',`rotate(${kneeAngle} 32 73)`);
  ankle.setAttribute('transform',`rotate(${-hipAngle-kneeAngle} 33 87)`);
  const radians=Math.PI/180;
  const hip=hipAngle*radians, shin=(hipAngle+kneeAngle)*radians;
  const ankleY=59-Math.sin(hip)+14*Math.cos(hip)+Math.sin(shin)+14*Math.cos(shin);
  return ankleY+7;
}

export function animateListings(root: HTMLElement) {
  const media = gsap.matchMedia();
  media.add(motion, () => {
    const items = root.querySelectorAll('.xp-listing');
    if (items.length) gsap.from(items, {
      y: 90, x: i => (1.5-i)*48, rotation: i => (i-1.5)*13, scale: .88,
      stagger: .09, duration: .85, ease: 'back.out(1.45)',
      scrollTrigger: {trigger: items[0], start:'top 94%'},
    });
    ScrollTrigger.refresh();
  },root);
  return () => media.revert();
}

export function animateJourney(root: HTMLElement, skip: MutableRefObject<(() => void) | undefined>) {
  const media = gsap.matchMedia();
  media.add(motion, () => {
    const one = <T extends Element=HTMLElement>(s:string) => root.querySelector<T>(s)!;
    const all = (s:string) => Array.from(root.querySelectorAll<HTMLElement>(s));
    const intro = gsap.timeline();
    intro.set('.xp-intro',{display:'grid',autoAlpha:1})
      .fromTo('.xp-intro i',{yPercent:80},{yPercent:-100,duration:.85,stagger:.10,ease:'power3.inOut'})
      .from('.xp-intro svg',{rotation:-9,scale:.82,duration:.56,ease:'back.out(2)'},0)
      .to('.xp-intro',{autoAlpha:0,duration:.2},.7)
      .set('.xp-intro',{display:'none'},.91)
      .from('.xp-line i',{scaleY:.14,scaleX:1.25,y:35,opacity:0,stagger:.021,duration:.45,ease:'back.out(2.25)'},.42)
      .from('.xp-box',{y:-172,rotation:-12,svgOrigin:'210 270',duration:.95,ease:'bounce.out'},.44)
      .from('.xp-flap',{scaleY:.09,transformOrigin:'50% 0%',duration:.48,ease:'back.out(2)'},.95)
      .from('.xp-equipment',{y:73,scale:.74,opacity:0,rotation:-9,svgOrigin:'200 190',duration:.72,ease:'back.out(2)'},.95);
    intro.from('.xp-equipment > g',{y:18,rotation:-6,stagger:.065,duration:.55,ease:'elastic.out(1,.5)'},1.15);
    skip.current=()=>intro.progress(1);
    const skipOnFocus=(e:FocusEvent)=>{if (!one('.xp-intro').contains(e.target as Node)) skip.current?.();};
    root.addEventListener('focusin',skipOnFocus);
    const path=one<SVGPathElement>('.xp-trail');
    const traveller=one('.xp-traveller');
    const legs=all('.xp-traveller .xp-leg');
    const knees=all('.xp-traveller .xp-knee');
    const ankles=all('.xp-traveller .xp-ankle');
    const pelvis=one('.xp-traveller .xp-pelvis'), pack=one('.xp-traveller .xp-pack'), arms=one('.xp-traveller .xp-arms');
    const parcel=one('.xp-traveller .xp-carried'), slot=one('.xp-sender-slot');
    const receiver=one('.xp-receiver-slot');
    const recvLegs=all('.xp-receiver-slot .xp-leg');
    const recvKnees=all('.xp-receiver-slot .xp-knee');
    const recvAnkles=all('.xp-receiver-slot .xp-ankle');
    const recvPelvis=one('.xp-receiver-slot .xp-pelvis');
    const recvTorso=one('.xp-receiver-slot .xp-torso');
    const recvPack=one('.xp-receiver-slot .xp-pack');
    const recvArms=one('.xp-receiver-slot .xp-arms');
    const recvBox=one('.xp-receiver-slot .xp-received-box');
    const recvNeutral=one('.xp-receiver-slot .xp-mouth-neutral');
    const recvSmile=one('.xp-receiver-slot .xp-mouth-smile');
    const senderNeutral=one('.xp-traveller .xp-mouth-neutral');
    const senderSmile=one('.xp-traveller .xp-mouth-smile');
    const senderHead=one('.xp-traveller .xp-head');
    const bubble=one('.xp-celebrate-bubble');
    const sparkles=all('.xp-celebrate-sparkles .xp-sparkle');
    const celebrateState={bend:0,jumpY:0};
    let celebrated=false;
    let celebrateTl:gsap.core.Timeline|null=null;
    const applyReceiverPose=()=>{
      const back=poseCrouch(recvLegs[0],recvKnees[0],recvAnkles[0],celebrateState.bend);
      const front=poseCrouch(recvLegs[1],recvKnees[1],recvAnkles[1],celebrateState.bend);
      const crouchDrop=94-Math.max(back,front);
      recvPelvis.setAttribute('transform',`translate(0 ${crouchDrop+celebrateState.jumpY})`);
    };
    const resetCelebration=()=>{
      celebrateTl?.kill();
      celebrateTl=null;
      celebrateState.bend=0;
      celebrateState.jumpY=0;
      applyReceiverPose();
      gsap.set(parcel,{opacity:1});
      gsap.set(recvBox,{opacity:0});
      gsap.set([recvNeutral,senderNeutral],{opacity:1});
      gsap.set([recvSmile,senderSmile],{opacity:0});
      gsap.set([recvTorso,recvPack,recvArms,senderHead],{rotation:0});
      gsap.set(bubble,{opacity:0,scale:.4,y:8});
      gsap.set(sparkles,{opacity:0,scale:.3});
    };
    const playCelebration=()=>{
      celebrateTl?.kill();
      celebrateTl=gsap.timeline({onUpdate:applyReceiverPose});
      celebrateTl
        .set(parcel,{opacity:0},0)
        .set(recvBox,{opacity:1},0)
        .to(recvNeutral,{opacity:0,duration:.12},0)
        .to(recvSmile,{opacity:1,duration:.18},.02)
        // Anticipation crouch
        .to(celebrateState,{bend:.9,duration:.18,ease:'power2.inOut'},.05)
        .to(recvTorso,{rotation:5,svgOrigin:'30 56',duration:.18,ease:'power2.inOut'},.05)
        .to(recvArms,{rotation:4,svgOrigin:'25 38',duration:.18,ease:'power2.inOut'},.05)
        // Joyful jump with coordinated backpack & box follow-through
        .to(celebrateState,{bend:-.15,duration:.12,ease:'power2.out'},.23)
        .to(celebrateState,{jumpY:-16,duration:.24,ease:'power2.out'},.23)
        .to(recvTorso,{rotation:-3,svgOrigin:'30 56',duration:.22,ease:'power2.out'},.23)
        .to(recvPack,{rotation:-9,svgOrigin:'20 32',duration:.22,ease:'power2.out'},.23)
        .to(recvArms,{rotation:-7,svgOrigin:'25 38',duration:.22,ease:'power2.out'},.23)
        // Speech bubble & celebratory sparkles
        .fromTo(bubble,{opacity:0,scale:.4,y:8,xPercent:-50},{opacity:1,scale:1,y:0,xPercent:-50,duration:.42,ease:'back.out(2.1)'},.25)
        .fromTo(sparkles,{opacity:0,scale:.3,svgOrigin:'60 24'},{opacity:1,scale:1,duration:.36,stagger:.06,ease:'back.out(2.2)'},.26)
        // Green Campus Hero responds with a warm smile and friendly nod
        .to(senderNeutral,{opacity:0,duration:.14},.32)
        .to(senderSmile,{opacity:1,duration:.2},.34)
        .to(senderHead,{keyframes:[{rotation:8,duration:.18,ease:'power2.out'},{rotation:0,duration:.28,ease:'power2.inOut'}],svgOrigin:'34 22'},.34)
        // Natural landing & recovery bounce
        .to(celebrateState,{jumpY:0,duration:.22,ease:'power2.in'},.47)
        .to(celebrateState,{bend:.75,duration:.11,ease:'power2.out'},.65)
        .to(celebrateState,{bend:0,duration:.26,ease:'elastic.out(1,0.5)'},.76)
        .to(recvTorso,{rotation:0,svgOrigin:'30 56',duration:.32,ease:'elastic.out(1,0.55)'},.66)
        .to(recvPack,{rotation:0,svgOrigin:'20 32',duration:.34,ease:'elastic.out(1,0.5)'},.66)
        .to(recvArms,{rotation:0,svgOrigin:'25 38',duration:.34,ease:'elastic.out(1,0.5)'},.66)
        // Fade sparkles and speech bubble naturally after a brief hold
        .to(sparkles,{opacity:0,scale:.5,duration:.35,stagger:.04,ease:'power2.in'},1.65)
        .to(bubble,{opacity:0,y:-5,duration:.45,ease:'power2.in'},1.85);
    };
    resetCelebration();
    const journey={p:0};
    let length=0, approach=0, dockX=0, dockY=0, travelScale=1;
    const measure=()=>{
      const w=root.clientWidth, rail=w<700?16:w*.065;
      const hero=one('.xp-hero').offsetHeight, finish=one('.xp-end').offsetTop;
      const art=one('.xp-parcel').getBoundingClientRect(), bounds=root.getBoundingClientRect();
      const startX=art.left-bounds.left+art.width*.72, startY=art.top-bounds.top+art.height*.87;
      const dock=slot.getBoundingClientRect();
      dockX=dock.left-bounds.left+dock.width/2;
      dockY=dock.top-bounds.top+dock.height*94/96;
      travelScale=Math.min(74,Math.max(34,w*.05))/dock.width;
      const route=`M ${startX} ${startY} C ${w*.96} ${hero*1.03}, ${w*.23} ${hero*.84}, ${rail} ${hero+55}
        C ${rail*.3} ${hero+175}, ${rail*1.4} ${hero+240}, ${rail} ${hero+360}
        S ${rail*.75} ${finish-170}, ${rail} ${finish-70}`;
      path.setAttribute('d',route);
      const approachDistance=path.getTotalLength();
      path.setAttribute('d',route+` C ${rail} ${dockY}, ${dockX-70} ${dockY}, ${dockX} ${dockY}`);
      length=path.getTotalLength();
      approach=approachDistance/length;
      path.style.strokeDasharray=String(length);
      draw();
    };
    function draw() {
      const closing=clamp01((journey.p-approach)/(1-approach));
      const arrival=clamp01(closing/.76);
      // Match the incoming speed, decelerate to zero, then reserve the last beat for the box.
      const eased=arrival*.76*(1-arrival)**2+smooth(arrival);
      const dist=length*(journey.p<approach?journey.p:approach+(1-approach)*eased);
      const point=path.getPointAtLength(dist), next=path.getPointAtLength(Math.min(length,dist+2));
      const phase=dist/8, left=next.x<point.x-.08;
      path.style.strokeDashoffset=String(length-dist);
      const settled=smooth(clamp01((arrival-.52)/.48)), stride=1-settled;
      const scale=travelScale+(1-travelScale)*settled;
      gsap.set(traveller,{x:point.x-dockX,y:point.y-dockY,scaleX:left?-scale:scale,scaleY:scale});
      const back=poseLeg(legs[0],knees[0],ankles[0],phase,stride);
      const front=poseLeg(legs[1],knees[1],ankles[1],phase+Math.PI,stride);
      pelvis.setAttribute('transform',`translate(0 ${94-Math.max(back,front)})`);
      pack.setAttribute('transform',`rotate(${3*Math.cos(phase)*stride} 20 32)`);
      arms.setAttribute('transform',`rotate(${2.5*Math.sin(phase)*stride} 25 38)`);
      const pass=smooth(clamp01((closing-.76)/.24));
      parcel.setAttribute('transform',`translate(${39*pass} ${-3*Math.sin(pass*Math.PI)})`);
      gsap.set(receiver,{x:90*(1-smooth(arrival))});
      if(closing>=.985&&!celebrated){celebrated=true;playCelebration();}
      else if(closing<.93&&celebrated){celebrated=false;resetCelebration();}
    }
    measure();
    gsap.to(journey,{p:1,ease:'none',onUpdate:draw,scrollTrigger:{trigger:root,start:'top top',end:'bottom bottom',scrub:.55,onRefresh:measure}});
    for (const [i,item] of all('.xp-paper').entries()) {
      gsap.from(item,{y:90,x:i%2?45:-40,rotation:i%2?18:-16,scale:1.08,duration:.85,ease:'back.out(1.6)',scrollTrigger:{trigger:item,start:'top 93%'}});
    }
    const ribbon=one('.xp-ribbon');
    gsap.fromTo('.xp-unroll',{attr:{width:0}},{attr:{width:2500},ease:'none',scrollTrigger:{trigger:ribbon,start:'top bottom',end:'center 45%',scrub:.45}});
    let offset=0,boost=0,inView=false;
    const print=one<SVGTextPathElement>('.xp-ribbon textPath');
    // Wrap at one printed phrase, measured only on layout changes.
    const phraseLength=()=>print.getSubStringLength(0,(print.textContent?.length||0)/7)||750;
    let repeat=phraseLength();
    const tick=(_:number,delta:number)=>{
      const dt=Math.min(delta,50)/1000;
      boost*=Math.exp(-3*dt);offset=(offset+(20+boost)*dt)%repeat;
      print.setAttribute('startOffset',String(-offset));
    };
    const watch=()=>{gsap.ticker.remove(tick);if(inView&&!document.hidden)gsap.ticker.add(tick);};
    ScrollTrigger.create({trigger:ribbon,start:'top bottom',end:'bottom top',onToggle:s=>{inView=s.isActive;watch();},onUpdate:s=>{boost=Math.min(230,Math.abs(s.getVelocity())*.065);},onRefresh:()=>{repeat=phraseLength();}});
    document.addEventListener('visibilitychange',watch);
    const workflow=one('.xp-work');
    const steps=all('.xp-work li');
    const tl=gsap.timeline({scrollTrigger:{trigger:workflow,start:'top 70px',end:'bottom bottom',scrub:.45}});
    tl.fromTo('.xp-work-hero',{x:-75,opacity:0},{x:-22,opacity:1,duration:1},.5)
      .fromTo('.xp-work-package',{x:-102,y:3},{x:-45,y:0,duration:.65,ease:'power2.inOut'},.85)
      .fromTo('.xp-lens',{scale:.1,autoAlpha:0,svgOrigin:'148 142'},{scale:1,autoAlpha:1,duration:.55},1.6)
      .to('.xp-lens',{x:10,y:8,duration:.45},2.15).to('.xp-lens',{autoAlpha:0,duration:.3},2.65)
      .to('.xp-work-hero',{x:20,duration:.8},2.8)
      .to('.xp-work-package',{x:0,y:1,duration:.8,ease:'power2.inOut'},2.8)
      .from('.xp-work-buyer',{x:35,opacity:0,duration:.65},2.8)
      .fromTo('.xp-wipe',{attr:{width:0}},{attr:{width:260},duration:.7},3.7);
    steps.forEach((s,i)=>tl.fromTo(s,{opacity:.47},{opacity:1,duration:.25,immediateRender:false},i));
    gsap.from('.xp-end h2 i',{rotation:i=>i%2?12:-9,y:55,stagger:.045,ease:'back.out(2)',scrollTrigger:{trigger:'.xp-end',start:'top 80%'}});
    let active=true,refresh=0;
    const queue=()=>{if(active){cancelAnimationFrame(refresh);refresh=requestAnimationFrame(()=>ScrollTrigger.refresh());}};
    const observer=new ResizeObserver(queue);observer.observe(root);
    document.fonts.ready.then(queue);
    return ()=>{active=false;cancelAnimationFrame(refresh);observer.disconnect();skip.current=undefined;gsap.ticker.remove(tick);document.removeEventListener('visibilitychange',watch);root.removeEventListener('focusin',skipOnFocus);
      celebrateTl?.kill();
      for(const part of [...legs,...knees,...ankles,pelvis,arms,pack,parcel,...recvLegs,...recvKnees,...recvAnkles,recvPelvis]) part.removeAttribute('transform');
      traveller.style.removeProperty('transform'); receiver.style.removeProperty('transform');
    };
  },root);
  return ()=>media.revert();
}
