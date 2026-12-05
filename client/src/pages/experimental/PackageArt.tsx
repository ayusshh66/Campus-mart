export function Calculator() {
  return <g stroke="#152d24" strokeWidth="2">
    <rect x="0" y="0" width="72" height="132" rx="9" fill="#27483e" />
    <rect x="5" y="4" width="62" height="122" rx="6" fill="#3d6053" />
    <rect x="10" y="13" width="52" height="24" rx="2" fill="#dae8ab" />
    <text x="56" y="31" textAnchor="end" fill="#264335" stroke="none" fontFamily="monospace" fontSize="13">3.14159</text>
    <ellipse cx="36" cy="49" rx="11" ry="7" fill="#9aaa92" />
    {Array.from({ length: 25 }, (_, i) => <rect key={i} x={7 + i % 5 * 12} y={62 + Math.floor(i / 5) * 12} width="9" height="7" rx="2" strokeWidth="1" fill={i === 3 || i === 4 ? '#eaa477' : '#e5e8cf'} />)}
  </g>;
}
/*
  The parcel keeps its original artwork. It is split into nested transform layers so the
  scroll intro (animateJourney), the continuous idle loops (journey.css) and the pointer
  driven pops (parcelLife.ts) never write to the same element:

    .xp-parcel-shadow        rest + squash, driven by the life module only
    .xp-box                  entrance timeline hook (animateJourney)
      .xp-box-bounce         hover squash-and-stretch (life module)
        .xp-box-float        CSS idle float + rocking (journey.css)
          .xp-item-idle      CSS staggered idle per engineering item
            .xp-item-lift    hover pop (life module, transform origin of the item)
              .xp-item-inner inner spring layer

  Keep this order: `.xp-box` stays on the outer group and every item stays a direct
  child of `.xp-equipment`, so the existing intro tween selectors keep matching.
*/
export function Parcel() {
  return <svg className="xp-parcel" viewBox="0 0 420 360" aria-label="A delivery box packed with engineering books, calculator, drawing tools and a coiled cable" role="img">
    <g className="xp-parcel-shadow"><g className="xp-parcel-shadow-idle"><ellipse cx="213" cy="321" rx="137" ry="15" fill="#102b20" opacity=".18" /></g></g>
    <g className="xp-box" stroke="#25382c" strokeWidth="2.4" strokeLinejoin="round">
      <g className="xp-box-bounce">
        <g className="xp-box-float">
          <path d="m72 186 146-49 132 39-127 74Z" fill="#7c5637" />
          <g className="xp-equipment">
            {/* mathematics textbook */}
            <g className="xp-item-idle xp-idle-book"><g className="xp-item-lift"><g className="xp-item-inner">
              <g transform="translate(166 52) rotate(9)">
                <path d="M0 5 83 0l8 143-84 6Z" fill="#e9dfb7" />
                <path d="m0 5 77-6 7 139-78 7Z" fill="#b8a6d2" />
                <path className="xp-leaf" d="M3 6 80 0l7 136" fill="#cfc0e4" strokeWidth="1.6" />
                <path d="m9 10 6 119m2-103 44-4m-43 12 36-3" fill="none" />
                <text x="17" y="61" fontSize="13" stroke="none" fill="#28392d" fontWeight="800">MATHS</text>
              </g>
            </g></g></g>
            {/* scientific calculator */}
            <g className="xp-item-idle xp-idle-calculator"><g className="xp-item-lift"><g className="xp-item-inner">
              <g transform="translate(88 48) rotate(-14 30 75)"><Calculator /></g>
            </g></g></g>
            {/* yellow engineering set square */}
            <g className="xp-item-idle xp-idle-square"><g className="xp-item-lift"><g className="xp-item-inner">
              <path fill="#f8c166" fillRule="evenodd" d="m246 169 34-128 52 129Zm31-27 25 1-16-51Z" />
              <path d="m265 155 6 2m-4-13 6 2m-3-13 6 2m-2-14 6 2" />
            </g></g></g>
            {/* electronic cable and plug */}
            <g className="xp-item-idle xp-idle-cable"><g className="xp-item-lift"><g className="xp-item-inner">
              <path d="M299 177q25-27 16-55-10-22-22-8-12 19 15 21t29-28" fill="none" strokeWidth="7" />
              <path d="m331 103 12-15 8 6-12 15Z" fill="#dedecb" />
            </g></g></g>
          </g>
          <g className="xp-box-body">
            <path d="m72 186 147 34 4 103-140-45Z" fill="#dfa867" /><path d="m219 220 131-44-14 104-113 43Z" fill="#bd834a" />
            <path d="m273 221 20-7-4 48-9-3-9 8Z" fill="#ebce92" stroke="none" />
            <g transform="matrix(.96,.26,0,1,105,230)"><rect width="79" height="31" rx="2" fill="#f5ecd1" /><text x="6" y="13" fontSize="9" fontFamily="monospace" fill="#213d2b" stroke="none">KAMPU<tspan className="fill-[#E8CE80] dark:fill-[#C6DE41]" fontWeight="900">S</tspan>MART</text>
              {[7, 10, 16, 19, 23, 30, 33, 39, 42, 47, 54, 59, 66, 70].map((x, i) => <path key={x} d={`M${x} 18v8`} strokeWidth={i % 3 + 1} />)}</g>
            <g className="xp-flap-pivot xp-flap-left"><path className="xp-flap" d="m72 186 147 34-23 24-147-39Z" fill="#f2c58b" /></g>
            <g className="xp-flap-pivot xp-flap-right"><path className="xp-flap" d="m219 220 131-44 22 16-127 53Z" fill="#f3c388" /></g>
          </g>
        </g>
      </g>
    </g>
  </svg>;
}

export function Courier({ receiver = false, carrying = !receiver }: { receiver?: boolean; carrying?: boolean }) {
  return <svg viewBox="0 0 75 96" aria-hidden="true" stroke="#20362d" strokeWidth="2.3" strokeLinejoin="round">
    <g className="xp-pelvis">
      {[false, true].map(front => <g key={String(front)} className={front ? 'xp-leg front' : 'xp-leg back'}>
        <path d="m27 56 13 1-4 19-8-1Z" fill={front ? '#567078' : '#374e55'} />
        <g className="xp-knee"><path d="m27 72 9-1 2 17-9 2Z" fill="#536871" /><g className="xp-ankle"><path d="m28 85 10-1 3 4 7 2v4H27Z" fill="#faf1d9" /></g></g>
      </g>)}
      <g className="xp-torso"><g className="xp-pack"><path d="M22 32Q9 25 8 43L5 58q5 7 17 3Z" fill="#ce8b59" /><path d="m8 48 10 2-1 8-10-1Z" fill="#aa6949" /></g>
        <path d="M22 28q10-6 18 3l5 23-5 8-20-1-2-18Z" fill={receiver ? '#bea6d7' : '#c6de41'} /><path d="m19 30 7-5 13 3-9 9Z" fill="#84a453" />
        <g className="xp-head">
          <path d="M21 13q1-12 16-9 8 2 8 13l4 5-5 1q-2 10-12 7l-8-5Z" fill="#dd9f78" />
          <path d="M20 22q-9-6-3-14l-4-1q5-7 11-5 6-5 12-1 8-2 13 6-2 6-12 6l1-4-9 7-3 7Z" fill="#373039" />
          <circle cx="39" cy="17" r="1.4" fill="#26382b" />
          <path className="xp-mouth-neutral" d="m37 24 5-1" fill="none" />
          <path className="xp-mouth-smile" d="m36 23q4 3.5 7-1" fill="none" strokeLinecap="round" style={{ opacity: 0 }} />
        </g>
        <g className="xp-arms">
          {carrying && <g className="xp-carried"><path d="m39 35 3-9 6 1-1 9m6-1 2-11 7 2-1 12" fill="#b4c7bc" /><path d="m38 34 21 3 12-5-1 24-12 5-20-6Z" fill="#dda765" /><path d="m59 37-1 24m-10-25 5 1v7l-5-1Z" fill="#f7dba2" /></g>}
          {receiver && <g className="xp-received-box" transform="translate(2 0)" style={{ opacity: 0 }}><path d="m39 35 3-9 6 1-1 9m6-1 2-11 7 2-1 12" fill="#b4c7bc" /><path d="m38 34 21 3 12-5-1 24-12 5-20-6Z" fill="#dda765" /><path d="m59 37-1 24m-10-25 5 1v7l-5-1Z" fill="#f7dba2" /></g>}
          <path d="m25 38 8 12 13-2" fill="none" stroke="#36543b" strokeWidth="9" /><path d="m25 38 8 12 12-2" fill="none" stroke={receiver ? '#bea6d7' : '#c6de41'} strokeWidth="6" /><path d="M44 45q7-5 10 1l-2 5-8 1Z" fill="#dd9f78" /></g>
      </g></g></svg>;
}
