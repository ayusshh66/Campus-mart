import { useEffect, useRef } from 'react';
import createGlobe from 'cobe';
import { motion, useReducedMotion } from 'framer-motion';
import { MapPin } from 'lucide-react';
import { useTheme } from '../context/ThemeContext';
import { campusLocations, campusPhotos } from '../config/campusLocations';
import type { College } from '../services/api';

const rad = Math.PI / 180;
const home = campusLocations.MAIT;
function cardPosition(index: number, count: number) {
  const angle = (index / count * 360 - 110) * rad;
  return [50 + 38 * Math.cos(angle), 50 + 36 * Math.sin(angle)];
}

export function CampusGlobe({ campuses, selected, onSelect }: {
  campuses: College[]; selected: College | null; onSelect: (campus: College) => void;
}) {
  const { isDark } = useTheme();
  const reduced = useReducedMotion();
  const host = useRef<HTMLDivElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const focus = useRef<(location: number[]) => void>();
  useEffect(() => {
    const container = host.current!;
    const scene = stage.current!;
    const canvas = document.createElement('canvas');
    container.append(canvas);
    const markers = campuses.map(c => ({ id: c.code, location: campusLocations[c.code], size: .025 }));
    const lines = scene.querySelectorAll('line');
    const slots = scene.querySelectorAll<HTMLElement>('.cm-photo-slot');
    let target = home;
    let phi = -Math.PI / 2 - home[1] * rad, theta = home[0] * rad;
    let velocity = 0, idle = 0, clock = 0, frame = 0, last = 0;
    let visible = false, drag: { id: number; x: number; y: number } | null = null;
    const width = container.clientWidth || 300;
    const globe = createGlobe(canvas, {
      width, height: width, phi, theta, devicePixelRatio: Math.min(devicePixelRatio, 2),
      dark: isDark ? 1 : 0, diffuse: 1.4, mapSamples: 16000, mapBrightness: isDark ? 6 : 2,
      baseColor: isDark ? [.41,.48,.31] : [.91,.94,.83], glowColor: isDark ? [.18,.23,.11] : [.81,.84,.70],
      markerColor: [.78,.91,.2], markerElevation: 0, markers,
    });
    // COBE wraps the canvas when WebGL is available. Keep an atlas-style fallback otherwise.
    const hasGlobe = canvas.parentElement !== container;
    scene.classList.toggle('cm-no-webgl', !hasGlobe);
    function render(now: number) {
      frame = 0;
      const dt = Math.min((now - last) / 1000, .045);
      last = now;
      if (!drag && !reduced) {
        clock += dt;
        phi += velocity * dt;
        velocity *= Math.exp(-4 * dt);
        if (now > idle) {
          const goal = -Math.PI / 2 - target[1] * rad + .45 * Math.sin(clock * .19);
          const ease = 1 - Math.exp(-2.3 * dt);
          phi += Math.atan2(Math.sin(goal - phi), Math.cos(goal - phi)) * ease;
          theta += (target[0] * rad - theta) * ease;
        }
      }
      globe.update({ phi, theta });
      // Orthographic projection in COBE's coordinate system, independent of CSS anchor support.
      markers.forEach(({ location: [lat, lon] }, i) => {
        const a = lat * rad;
        const x = Math.cos(a) * Math.cos(lon * rad + phi);
        const depth = -Math.cos(a) * Math.sin(lon * rad + phi);
        const y = Math.cos(theta) * Math.sin(a) - Math.sin(theta) * depth;
        const front = Math.sin(theta) * Math.sin(a) + Math.cos(theta) * depth > 0;
        lines[i]?.setAttribute('x1', String(50 + 40 * x));
        lines[i]?.setAttribute('y1', String(50 - 40 * y));
        lines[i]?.style.setProperty('opacity', front ? '.55' : '0');
        if (slots[i] && slots[i].inert === front) {
          slots[i].inert = !front;
          slots[i].style.setProperty('--visible', front ? '1' : '0');
        }
      });
      if (visible && !document.hidden && !reduced && hasGlobe) frame = requestAnimationFrame(render);
    }
    function schedule() {
      cancelAnimationFrame(frame);
      if (visible && !document.hidden) frame = requestAnimationFrame(render);
    }
    focus.current = ([lat, lon]) => {
      target = [lat, lon]; clock = 0; idle = 0; velocity = 0;
      if (reduced) { phi = -Math.PI / 2 - lon * rad; theta = lat * rad; }
      schedule();
    };
    function down(e: PointerEvent) {
      if (!e.isPrimary || e.button !== 0 || !hasGlobe) return;
      drag = { id: e.pointerId, x: e.clientX, y: e.clientY };
      canvas.setPointerCapture(e.pointerId);
      velocity = 0;
    }
    function move(e: PointerEvent) {
      if (!drag || drag.id !== e.pointerId) return;
      const dx = (e.clientX - drag.x) * .008;
      phi += dx;
      theta = Math.max(-1.3, Math.min(1.3, theta + (e.clientY - drag.y) * .005));
      velocity = Math.max(-3, Math.min(3, dx * 45));
      drag = { id: e.pointerId, x: e.clientX, y: e.clientY };
      schedule();
    }
    function up() { drag = null; idle = performance.now() + 1800; }
    canvas.addEventListener('pointerdown', down);
    canvas.addEventListener('pointermove', move);
    canvas.addEventListener('lostpointercapture', up);
    document.addEventListener('visibilitychange', schedule);
    const resize = new ResizeObserver(() => {
      const size = container.clientWidth;
      if (size) globe.update({ width: size, height: size });
      schedule();
    });
    resize.observe(container);
    const observer = new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; schedule(); });
    observer.observe(scene);
    return () => {
      observer.disconnect(); resize.disconnect(); cancelAnimationFrame(frame);
      document.removeEventListener('visibilitychange', schedule);
      canvas.removeEventListener('pointerdown', down); canvas.removeEventListener('pointermove', move);
      canvas.removeEventListener('lostpointercapture', up);
      focus.current = undefined; globe.destroy(); container.replaceChildren();
    };
  }, [campuses, isDark, reduced]);
  useEffect(() => { if (selected) focus.current?.(campusLocations[selected.code]); }, [selected, isDark, reduced]);
  return <div className="cm-globe-stage" ref={stage}>
    <div ref={host} className="cm-globe-canvas" aria-hidden="true" />
    <svg viewBox="0 0 100 100" aria-hidden="true">{campuses.map((c, i) => {
      const [x, y] = cardPosition(i, campuses.length);
      return <line key={c.id} x1="50" y1="50" x2={x} y2={y} />;
    })}</svg>
    {campuses.map((c, i) => {
      const [x, y] = cardPosition(i, campuses.length);
      return <div className="cm-photo-slot" key={c.id} style={{ left: x + '%', top: y + '%' }}>
        <motion.button className="cm-polaroid" title={c.name} aria-label={c.name}
          onFocus={() => onSelect(c)} onClick={() => onSelect(c)}
          animate={{ rotate: (i % 2 ? 5 : -5), scale: selected?.id === c.id ? 1.09 : 1 }}
          whileHover={reduced ? undefined : { scale: 1.14, rotate: 0 }}
          transition={reduced ? { duration: 0 } : { type: 'spring', stiffness: 260, damping: 22 }}>
          {campusPhotos[c.code] ? <img src={campusPhotos[c.code]} loading="lazy" alt="" /> : <span className="cm-location-print"><MapPin /></span>}
          <strong>{c.code}</strong>
        </motion.button>
      </div>;
    })}
  </div>;
}
