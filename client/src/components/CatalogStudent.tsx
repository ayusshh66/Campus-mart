import { motion, useReducedMotion } from 'framer-motion';

const rise = { type: 'spring', stiffness: 112, damping: 17, mass: 1.15 } as const;

export function CatalogStudent() {
  const still = useReducedMotion();

  return (
    <svg aria-hidden="true" focusable="false" viewBox="0 0 148 104"
      className="pointer-events-none absolute right-[9%] bottom-[calc(100%-4px)] h-[52px] w-auto select-none sm:right-[15%]">
      {/* This inner viewport ends at the panel lip. Only the fingers cross it. */}
      <svg width="148" height="96" overflow="hidden">
        <motion.g variants={{ hidden: { y: 89 }, peek: { y: still ? 89 : 0 } }} transition={rise}
          stroke="#302929" strokeWidth="2.4" strokeLinejoin="round" strokeLinecap="round">
          {/* Dropped shoulders, folded hood and drawcords */}
          <path fill="#C6DE41" d="M15 105q4-22 23-28l21-7h30l22 7q15 6 22 28Z" />
          <path fill="#829936" d="M45 78q-7-13 7-15l38-1q14 0 13 13L76 89Z" />
          <path fill="#b7795b" d="M60 60h25l2 14-12 7-15-7Z" />
          <path fill="#d8ec70" d="m47 70 28 11-11 8q-12-3-17-19Zm52-1L75 81l10 7q11-5 14-19Z" />
          <path fill="none" d="m63 87-1 10m23-11 2 9m-47-8-5 13m72-13 5 13" />
          <motion.g variants={{ hidden: { rotate: 1 }, peek: { rotate: still ? 1 : -5 } }}
            style={{ transformOrigin: '74px 68px' }} transition={rise}>
            <path fill="#d89d76" d="M47 37q-10-4-9 6t11 12m49-17q9-5 8 5t-10 11" />
            <path fill="#efb78d" d="M46 31q1-21 28-21t26 23l-3 17q-3 14-17 19-9 4-20-2-13-7-14-22Z" />
            <path fill="#302e35" d="M45 43q-7-7-4-19l-5 1q0-12 13-15l-3-5q11-2 17 3Q75-2 87 4l-4 4q19-4 21 9l-5 1q8 9 0 23l-4-10q-8-1-10-12-8 14-24 15l4-7q-8 9-16 8l-1 10Z" />
            <path fill="none" stroke="#62535a" strokeWidth="2" d="M46 23q7-9 17-10m4 8q11-4 15-11m7 4q6 1 8 7" />
            <path fill="none" d="M53 39q5-4 11-2m14-1q6-4 12-1" />
            <g className="catalog-student-eyes">
              {[59, 84].map(x => <g key={x}>
                <ellipse cx={x} cy="44" rx="6" ry="5" fill="#fff4dd" strokeWidth="1.4" />
                <ellipse cx={x - 1} cy="45" rx="2.8" ry="3.4" fill="#302929" stroke="none" />
                <circle cx={x} cy="43" r="1" fill="white" stroke="none" />
              </g>)}
            </g>
            <path d="m72 45-2 7 4 1" stroke="#b57b59" fill="none" strokeWidth="1.7" />
            <path d="M65 59q8 6 17-2" fill="none" />
            <path d="m51 52 5 1m32-2 4-1" stroke="#d48f74" strokeWidth="3" />
            <circle cx="99" cy="51" r="2.2" fill="#C6DE41" strokeWidth="1.2" />
          </motion.g>
        </motion.g>
      </svg>
      {[false, true].map(right => (
        <g key={String(right)} transform={right ? 'translate(148) scale(-1 1)' : undefined}>
          <motion.g variants={{ hidden: { opacity: 0, y: 5 }, peek: { opacity: still ? 0 : 1, y: 0 } }}
            transition={{ ...rise, delay: right ? 0.06 : 0.03 }}>
            <path d="M24 96q-1-8 5-9 4-4 8-1 6-1 7 6l-1 6q-1 4-5 2-3 4-7 1-6 2-7-5Z"
              fill="#efb78d" stroke="#302929" strokeWidth="2" />
            <path d="m31 94 0 6m7-7v6" stroke="#af765a" strokeWidth="2" strokeLinecap="round" />
          </motion.g>
        </g>
      ))}
    </svg>
  );
}
