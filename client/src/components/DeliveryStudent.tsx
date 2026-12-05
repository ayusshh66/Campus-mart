import { memo, useEffect, useRef } from 'react';
import './DeliveryStudent.css';

// Seconds on a single shared clock. Feet settle under the hips during the lift.
const period = 19;
const beats = [0, .5, 2.75, 2.99, 3.23, 3.55, 5.8, 6.3, 6.8, period];
const poses = (values: string[]) => beats.map((s, i) => ({ offset: s / period, transform: values[i] }));
const shift = (x: number, y: number) => `translate(${x}px, ${y}px)`;

function Leg({ back }: { back?: boolean }) {
  const fabric = back ? '#38494d' : '#566873';
  return <g data-leg={back ? 'back' : 'front'} style={{ transformOrigin: '21px 40px' }}>
    <path d="M17 38q6-2 9 1l-3 13-6 1Z" fill={fabric} />
    <g data-shin="" style={{ transformOrigin: '20px 51px' }}>
      <path d="m17 50 6-1 1 12-6 1Z" fill={fabric} />
      <g data-foot="" style={{ transformOrigin: '21px 61px' }}>
        <path d="m18 59 5-1 2 3 5 1q2 1 1 3H17Z" fill={back ? '#949e87' : '#f2efe2'} />
        <path d="M18 64h12m-7-3 2-1" stroke="#47534b" fill="none" />
      </g>
    </g>
  </g>;
}

export const DeliveryStudent = memo(function DeliveryStudent() {
  const root = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    const el = root.current!;
    const reduced = matchMedia('(prefers-reduced-motion: reduce)');
    const animations: Animation[] = [];
    function track(selector: string, frames: Keyframe[]) {
      const animation = el.querySelector(selector)!.animate(frames, { duration: period * 1000, iterations: Infinity });
      animations.push(animation);
    }
    // A compact contact, passing and toe-off cycle. The rear leg leads by half a stride.
    const walking = [
      { start: 0, end: 2.75, steps: 4 }, { start: 3.55, end: 6.8, steps: 5 },
    ];
    function gait(selector: string, pose: (angle: number, weight: number) => string) {
      const frames: Keyframe[] = [];
      for (const { start, end, steps } of walking) {
        for (let i = 0; i <= steps * 8; i++) {
          const phase = i / 8;
          const weight = Math.min(1, phase * 2, (steps - phase) * 2);
          frames.push({ offset: (start + (end - start) * phase / steps) / period, transform: pose(phase * 2 * Math.PI, weight) });
        }
      }
      frames.push({ offset: 1, transform: pose(0, 0) });
      track(selector, frames);
    }
    track('.cm-delivery-track', poses([-20, 3, 46, 46, 46, 46, 83, 89, 120, 120].map(x => `translateX(${x}%)`)));
    for (const side of ['back', 'front']) {
      const leg = `[data-leg="${side}"]`;
      const phase = side === 'back' ? Math.PI : 0;
      gait(leg, (a,w) => `rotate(${25 * Math.sin(a + phase) * w}deg)`);
      gait(leg + ' [data-shin]', (a,w) => `rotate(${38 * Math.max(0, Math.cos(a + phase)) * w}deg)`);
      gait(leg + ' [data-foot]', (a,w) => `rotate(${-17 * Math.sin(a + phase) * w}deg)`);
    }
    gait('[data-body]', (a,w) => shift(0, -1.3 * Math.sin(a) ** 2 * w));
    gait('[data-pack]', (a,w) => `rotate(${4 * Math.sin(a - .4) * w}deg)`);
    gait('[data-items]', (a,w) => `rotate(${3 * Math.sin(a - .7) * w}deg)`);
    track('[data-load]', poses([0,0,0,1.6,-3.4,-.5,0,0,0,0].map(y => shift(0,y))));
    track('[data-head]', poses([0,0,1,10,-5,0,0,-6,0,0].map(d => `rotate(${d}deg)`)));
    track('[data-check]', [0,5.8,6,6.3,6.55,period].map((s,i) => ({
      offset: s / period, opacity: [0,0,1,1,0,0][i], transform: `scale(${[.4,.4,1.15,1,.8,.4][i]})`,
    })));
    track('[data-eye]', [0,2.89,2.96,3.04,period].map((s,i) => ({
      offset: s / period, transform: `scaleY(${i === 2 ? .12 : 1})`,
    })));
    const visibility = () => animations.forEach(a => {
      if (document.hidden || reduced.matches || !el.getClientRects().length) a.pause();
      else a.play();
    });
    const observer = new ResizeObserver(visibility);
    observer.observe(el);
    document.addEventListener('visibilitychange', visibility);
    reduced.addEventListener('change', visibility);
    visibility();
    return () => {
      observer.disconnect();
      document.removeEventListener('visibilitychange', visibility);
      reduced.removeEventListener('change', visibility);
      animations.forEach(a => a.cancel());
    };
  }, []);

  return <span className="cm-delivery-lane" aria-hidden="true" ref={root}>
    <span className="cm-delivery-track">
      <svg viewBox="0 0 60 68" focusable="false" fill="none" stroke="#25332c" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round">
        <Leg back />
        <Leg />
        <g data-body="">
          <g data-pack="" style={{ transformOrigin: '17px 24px' }}>
            <path d="M15 23q-7-4-10 4L3 39q1 5 10 4l5-16Z" fill="#c98654" />
            <path d="m5 33 6 1-1 6-6-1Z" fill="#996344" /><path d="m8 27 3 1" />
          </g>
          <path d="m16 21 9 1q5 4 5 9l-3 10q-7 3-14-1l1-13Z" fill="#b6d846" />
          <path d="M14 23q4-6 12-2l-5 7Z" fill="#829c3b" /><path d="m16 29-1 8m10-9 1 4" />
          <g data-head="" style={{ transformOrigin: '22px 22px' }}>
            <path d="m19 16 7 1-1 6q-3 3-6-1Z" fill="#ba7958" />
            <path d="M13 9q1-8 10-7 9 0 9 9l2 4-3 1q0 7-7 6-9-1-11-13Z" fill="#e9ab7c" />
            <path d="M12 14q-4-3-2-7l-2 1q0-5 7-6 2-4 8-2 5-2 9 3l3 1q-1 6-9 5l1-3q-3 4-8 5l-1 6-3-2Z" fill="#302c35" />
            <path d="M14 6q3-3 7-3" stroke="#77616a" /><path d="M27 11q2-1 4 0" />
            <ellipse data-eye="" cx="29" cy="13" rx="1.15" ry="1.45" fill="#282732" stroke="none" style={{ transformOrigin: '29px 13px' }} />
            <path d="M26 18q2 2 4 0" /><circle cx="17" cy="16" r="1" fill="#e4efad" stroke="none" />
          </g>
          <g data-load="">
            <path d="m25 26 7 6 9-1" stroke="#819b37" strokeWidth="5" />
            <g data-items="" style={{ transformOrigin: '41px 34px' }}>
              <path d="m31 32-2-12 5-1 3 13Z" fill="#7197ae" /><path d="m35 31 1-14 4 1-1 14Z" fill="#faf0d9" />
              <path d="m39 32 2-15 8 1-2 15Z" fill="#425762" /><path d="m42 20 5 .5-.5 3-5-.5Z" fill="#c9e9aa" />
              <path d="m42 26 3 .5m-3 2 3 .5" stroke="#b7c6c7" />
              <path d="m48 32 5-12 3 12Z" fill="#edb659" /><path d="m52 29 1-3" />
              <path d="m32 30-5-13" stroke="#dc7552" /><path d="M48 31q-3-7 2-7t2 6" stroke="#52605b" />
            </g>
            <path d="m29 29 16 2 10-3-1 15-9 4-15-3Z" fill="#c99056" />
            <path d="m45 31 10-3-1 15-9 4Z" fill="#ac754a" /><path d="m35 30 5 .6v5l-5-.7Z" fill="#eed19b" stroke="none" />
            <path d="m17 28 6 9 9 1" stroke="#34402b" strokeWidth="6.5" />
            <path d="m17 28 6 9 8 1" stroke="#b6d846" strokeWidth="4.5" />
            <path d="M30 36q4-3 7 0l-1 4-6 .2Z" fill="#e9ab7c" />
          </g>
        </g>
      </svg>
    </span>
    <svg data-check="" className="cm-delivery-check" viewBox="0 0 14 14">
      <circle cx="7" cy="7" r="6" fill="#bcdd48" stroke="#53692c" />
      <path d="m3.8 7 2.2 2.3L10.3 5" fill="none" stroke="#22351a" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  </span>;
});
