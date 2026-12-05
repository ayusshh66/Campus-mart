
import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import gsap from 'gsap';
import './workflow-hover.css';

const images = [
  '/workflow/01-pack-it.webp',
  '/workflow/02-pick-it-up.webp',
  '/workflow/03-inspect-it.webp',
  '/workflow/04-pass-it-on.webp',
  '/workflow/05-confirm-it.webp',
];

interface Props {
  rootRef: {
    readonly current: HTMLDivElement | null;
  };
}

export default function WorkflowHoverPreview({ rootRef }: Props) {
  const previewRef = useRef<HTMLDivElement>(null);

  const [active, setActive] = useState(false);
  const [index, setIndex] = useState(0);

  useEffect(() => {
    const root = rootRef.current;
    const preview = previewRef.current;

    if (!root || !preview) return;

    const controller = new AbortController();
    const options = { signal: controller.signal };

    const reducedMotion = window.matchMedia(
      '(prefers-reduced-motion: reduce)'
    );

    let activeRow: HTMLElement | null = null;

    // Smooth cursor-following animation
    const moveX = gsap.quickTo(preview, 'x', {
      duration: 0.65,
      ease: 'power3.out',
    });

    const moveY = gsap.quickTo(preview, 'y', {
      duration: 0.65,
      ease: 'power3.out',
    });

    function getRow(target: EventTarget | null) {
      if (!(target instanceof Element)) return null;

      const row = target.closest<HTMLElement>(
        '[data-workflow-preview]'
      );

      if (!row || !root!.contains(row)) return null;

      const rowIndex = Number(row.dataset.workflowPreview);

      if (
        !Number.isInteger(rowIndex) ||
        rowIndex < 0 ||
        rowIndex >= images.length
      ) {
        return null;
      }

      return row;
    }

    function movePreview(
      mouseX: number,
      mouseY: number,
      immediate = false
    ) {
      const width = preview!.offsetWidth;
      const height = preview!.offsetHeight;

      const gap = 28;
      const margin = 16;

      // Prefer displaying the image beside the cursor.
      let x = mouseX + gap;
      let y = mouseY - height / 2;

      // Move to the left if there is insufficient space.
      if (x + width > window.innerWidth - margin) {
        x = mouseX - width - gap;
      }

      // Prevent viewport overflow.
      x = Math.max(
        margin,
        Math.min(x, window.innerWidth - width - margin)
      );

      y = Math.max(
        margin,
        Math.min(y, window.innerHeight - height - margin)
      );

      if (immediate || reducedMotion.matches) {
        gsap.set(preview, { x, y });

        moveX(x, x);
        moveY(y, y);
      } else {
        moveX(x);
        moveY(y);
      }
    }

    function show(
      row: HTMLElement,
      x: number,
      y: number
    ) {
      const firstEntrance = activeRow === null;

      if (activeRow !== row) {
        activeRow = row;

        setIndex(Number(row.dataset.workflowPreview));
        setActive(true);
      }

      movePreview(x, y, firstEntrance);
    }

    function hide() {
      activeRow = null;
      setActive(false);
    }

    function handlePointerMove(event: PointerEvent) {
      if (event.pointerType === 'touch') return;

      const row = getRow(event.target);

      if (!row) {
        hide();
        return;
      }

      show(row, event.clientX, event.clientY);
    }

    function handlePointerOut(event: PointerEvent) {
      if (event.pointerType === 'touch') return;

      if (!getRow(event.relatedTarget)) {
        hide();
      }
    }

    // Keyboard accessibility
    function handleFocus(event: FocusEvent) {
      const row = getRow(event.target);

      if (!row || !row.matches(':focus-visible')) return;

      const rect = row.getBoundingClientRect();

      show(
        row,
        rect.left + rect.width * 0.6,
        rect.top + rect.height / 2
      );
    }

    function handleBlur(event: FocusEvent) {
      if (!getRow(event.relatedTarget)) {
        hide();
      }
    }

    // Mobile: tap a workflow row to preview its illustration.
    function handleTouch(event: PointerEvent) {
      if (event.pointerType !== 'touch') return;

      const row = getRow(event.target);

      if (!row || activeRow === row) {
        hide();
        return;
      }

      const rect = row.getBoundingClientRect();

      show(
        row,
        rect.left + rect.width / 2,
        rect.top + rect.height / 2
      );
    }

    function handleOutsideClick(event: PointerEvent) {
      if (!getRow(event.target)) {
        hide();
      }
    }

    function handleEscape(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        hide();
      }
    }

    root.addEventListener(
      'pointerover',
      handlePointerMove,
      options
    );

    root.addEventListener(
      'pointermove',
      handlePointerMove,
      options
    );

    root.addEventListener(
      'pointerout',
      handlePointerOut,
      options
    );

    root.addEventListener(
      'pointerleave',
      hide,
      options
    );

    root.addEventListener(
      'pointerup',
      handleTouch,
      options
    );

    root.addEventListener('focusin', handleFocus, options);
    root.addEventListener('focusout', handleBlur, options);

    document.addEventListener(
      'pointerdown',
      handleOutsideClick,
      options
    );

    document.addEventListener(
      'keydown',
      handleEscape,
      options
    );

    window.addEventListener('scroll', hide, {
      ...options,
      passive: true,
      capture: true,
    });

    window.addEventListener('resize', hide, options);
    window.addEventListener('blur', hide, options);

    return () => {
      controller.abort();

      moveX.tween.kill();
      moveY.tween.kill();

      gsap.killTweensOf(preview);
    };
  }, [rootRef]);

  return createPortal(
    <div
      ref={previewRef}
      className="cm-workflow-preview"
      data-active={active ? 'true' : 'false'}
      aria-hidden="true"
    >
      <div className="cm-workflow-preview-frame">
        <div
          className="cm-workflow-image-track"
          style={{
            transform: `translateY(-${index * 100}%)`,
          }}
        >
          {images.map((src) => (
            <div
              className="cm-workflow-image-slide"
              key={src}
            >
              <img
                src={src}
                alt=""
                draggable={false}
                decoding="async"
              />
            </div>
          ))}
        </div>
      </div>
    </div>,
    document.body
  );
}
