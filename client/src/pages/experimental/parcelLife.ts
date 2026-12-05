import { gsap } from 'gsap';

const motion = '(prefers-reduced-motion: no-preference)';

type ItemConfig = {
  selector: string;
  origin: string;
  onEnter: (lift: Element, inner: Element, item: Element) => void;
  onLeave: (lift: Element, inner: Element, item: Element) => void;
};

export function animateParcelLife(root: HTMLElement) {
  const media = gsap.matchMedia();

  media.add(motion, () => {
    const parcel = root.querySelector<SVGSVGElement>('.xp-parcel');
    if (!parcel) return;

    const boxBounce = parcel.querySelector('.xp-box-bounce');
    const boxBody = parcel.querySelector('.xp-box-body');
    const shadow = parcel.querySelector('.xp-parcel-shadow');
    const hoveredItems = new Set<Element>();
    const cleanups: Array<() => void> = [];

    const items: ItemConfig[] = [
      {
        selector: '.xp-idle-calculator',
        origin: '118 114',
        onEnter: (lift, inner) => {
          gsap.killTweensOf([lift, inner]);
          gsap.to(lift, {
            y: -30,
            scale: 1.09,
            svgOrigin: '118 114',
            duration: 0.42,
            ease: 'back.out(2.2)',
          });
          gsap.to(inner, {
            rotation: 8,
            svgOrigin: '118 114',
            duration: 0.65,
            ease: 'elastic.out(1, 0.42)',
          });
        },
        onLeave: (lift, inner) => {
          gsap.killTweensOf([lift, inner]);
          gsap.to(lift, {
            y: 0,
            scale: 1,
            svgOrigin: '118 114',
            duration: 0.44,
            ease: 'power3.out',
          });
          gsap.to(inner, {
            rotation: 0,
            svgOrigin: '118 114',
            duration: 0.44,
            ease: 'power3.out',
          });
        },
      },
      {
        selector: '.xp-idle-book',
        origin: '207 125',
        onEnter: (lift, inner, item) => {
          const leaf = item.querySelector('.xp-leaf');
          gsap.killTweensOf([lift, inner, leaf]);
          gsap.to(lift, {
            y: -26,
            scale: 1.05,
            svgOrigin: '207 125',
            duration: 0.44,
            ease: 'back.out(1.9)',
          });
          gsap.to(inner, {
            rotation: -6,
            svgOrigin: '207 125',
            duration: 0.48,
            ease: 'power3.out',
          });
          if (leaf) {
            gsap.to(leaf, {
              scaleX: 0.88,
              rotation: -7,
              svgOrigin: '169 125',
              duration: 0.45,
              ease: 'power2.out',
            });
          }
        },
        onLeave: (lift, inner, item) => {
          const leaf = item.querySelector('.xp-leaf');
          gsap.killTweensOf([lift, inner, leaf]);
          gsap.to(lift, {
            y: 0,
            scale: 1,
            svgOrigin: '207 125',
            duration: 0.44,
            ease: 'power3.out',
          });
          gsap.to(inner, {
            rotation: 0,
            svgOrigin: '207 125',
            duration: 0.44,
            ease: 'power3.out',
          });
          if (leaf) {
            gsap.to(leaf, {
              scaleX: 1,
              rotation: 0,
              svgOrigin: '169 125',
              duration: 0.4,
              ease: 'power2.out',
            });
          }
        },
      },
      {
        selector: '.xp-idle-square',
        origin: '286 112',
        onEnter: (lift, inner) => {
          gsap.killTweensOf([lift, inner]);
          gsap.to(lift, {
            y: -28,
            scale: 1.08,
            svgOrigin: '286 112',
            duration: 0.42,
            ease: 'back.out(2.2)',
          });
          gsap.to(inner, {
            rotation: 11,
            svgOrigin: '286 112',
            duration: 0.56,
            ease: 'elastic.out(1, 0.48)',
          });
        },
        onLeave: (lift, inner) => {
          gsap.killTweensOf([lift, inner]);
          gsap.to(lift, {
            y: 0,
            scale: 1,
            svgOrigin: '286 112',
            duration: 0.44,
            ease: 'power3.out',
          });
          gsap.to(inner, {
            rotation: 0,
            svgOrigin: '286 112',
            duration: 0.44,
            ease: 'power3.out',
          });
        },
      },
      {
        selector: '.xp-idle-cable',
        origin: '316 142',
        onEnter: (lift, inner) => {
          gsap.killTweensOf([lift, inner]);
          gsap.to(lift, {
            y: -18,
            scale: 1.07,
            svgOrigin: '316 142',
            duration: 0.36,
            ease: 'back.out(2)',
          });
          gsap.to(inner, {
            svgOrigin: '316 142',
            keyframes: [
              { rotation: -9, duration: 0.11, ease: 'power2.out' },
              { rotation: 8, duration: 0.13, ease: 'power2.inOut' },
              { rotation: -5, duration: 0.13, ease: 'power2.inOut' },
              { rotation: 2, duration: 0.12, ease: 'power2.inOut' },
              { rotation: 0, duration: 0.15, ease: 'power2.out' },
            ],
          });
        },
        onLeave: (lift, inner) => {
          gsap.killTweensOf([lift, inner]);
          gsap.to(lift, {
            y: 0,
            scale: 1,
            svgOrigin: '316 142',
            duration: 0.42,
            ease: 'power3.out',
          });
          gsap.to(inner, {
            rotation: 0,
            svgOrigin: '316 142',
            duration: 0.42,
            ease: 'power3.out',
          });
        },
      },
    ];

    for (const cfg of items) {
      const item = parcel.querySelector(cfg.selector);
      const lift = item?.querySelector('.xp-item-lift');
      const inner = item?.querySelector('.xp-item-inner');
      if (!item || !lift || !inner) continue;

      const handleEnter = (e: Event) => {
        e.stopPropagation();
        hoveredItems.add(item);
        cfg.onEnter(lift, inner, item);
      };
      const handleLeave = (e: Event) => {
        e.stopPropagation();
        hoveredItems.delete(item);
        cfg.onLeave(lift, inner, item);
      };

      item.addEventListener('pointerenter', handleEnter);
      item.addEventListener('pointerleave', handleLeave);
      cleanups.push(() => {
        item.removeEventListener('pointerenter', handleEnter);
        item.removeEventListener('pointerleave', handleLeave);
      });
    }

    if (boxBody && boxBounce) {
      let lastBoxPulse = 0;
      const handleBoxEnter = () => {
        const now = performance.now();
        if (now - lastBoxPulse < 380) return;
        lastBoxPulse = now;

        gsap.killTweensOf(boxBounce);
        gsap.to(boxBounce, {
          svgOrigin: '210 265',
          keyframes: [
            { scaleY: 0.965, scaleX: 1.02, y: 4, duration: 0.14, ease: 'power2.out' },
            { scaleY: 1.02, scaleX: 0.99, y: -4, duration: 0.18, ease: 'power2.out' },
            { scaleY: 1, scaleX: 1, y: 0, duration: 0.3, ease: 'elastic.out(1, 0.5)' },
          ],
        });

        if (shadow) {
          gsap.killTweensOf(shadow);
          gsap.to(shadow, {
            svgOrigin: '213 321',
            keyframes: [
              { scaleX: 1.04, opacity: 1.18, duration: 0.14, ease: 'power2.out' },
              { scaleX: 0.96, opacity: 0.85, duration: 0.18, ease: 'power2.out' },
              { scaleX: 1, opacity: 1, duration: 0.3, ease: 'power2.out' },
            ],
          });
        }

        const unhoveredLifts = items
          .map((cfg) => {
            const el = parcel.querySelector(cfg.selector);
            return el && !hoveredItems.has(el) ? el.querySelector('.xp-item-lift') : null;
          })
          .filter((el): el is Element => el !== null);

        if (unhoveredLifts.length) {
          gsap.killTweensOf(unhoveredLifts);
          gsap.to(unhoveredLifts, {
            stagger: 0.055,
            keyframes: [
              { y: -22, scale: 1.04, duration: 0.2, ease: 'power2.out' },
              { y: 0, scale: 1, duration: 0.44, ease: 'bounce.out' },
            ],
          });
        }
      };

      boxBody.addEventListener('pointerenter', handleBoxEnter);
      cleanups.push(() => boxBody.removeEventListener('pointerenter', handleBoxEnter));
    }

    return () => {
      cleanups.forEach((fn) => fn());
    };
  }, root);

  return () => media.revert();
}
