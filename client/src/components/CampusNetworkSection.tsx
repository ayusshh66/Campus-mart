import { useEffect, useState } from 'react';
import { api, type College } from '../services/api';
import { campusLocations } from '../config/campusLocations';
import { CampusGlobe } from './CampusGlobe';
import './CampusNetwork.css';

export function CampusNetworkSection() {
  const [campuses, setCampuses] = useState<College[]>([]);
  const [selected, select] = useState<College | null>(null);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    let active = true;
    api.getColleges().then(rows => {
      if (active) setCampuses(rows.filter(row => Object.prototype.hasOwnProperty.call(campusLocations, row.code)));
    }).catch(() => { if (active) setFailed(true); });
    return () => { active = false; };
  }, []);
  return <section className="cm-network" aria-labelledby="campus-network-heading">
    <div className="cm-network-copy">
      <h2 id="campus-network-heading">Different campuses.<br /><em>One community.</em></h2>
      <p>Connecting students, one campus at a time.</p>
      <div className="cm-campus-picker" aria-label="Explore a campus">
        {campuses.map(c => <button key={c.id} title={c.name} aria-label={c.name}
          aria-pressed={selected?.id === c.id} onClick={() => select(c)} onFocus={() => select(c)}>{c.code}</button>)}
      </div>
      <p className="cm-campus-detail" aria-live="polite">{selected?.name || (failed ? 'Campus directory unavailable.' : 'Delhi National Capital Region')}</p>
      <a href="/images/campuses/credits.txt">Photo credits</a>
    </div>
    <CampusGlobe campuses={campuses} selected={selected} onSelect={select} />
  </section>;
}
