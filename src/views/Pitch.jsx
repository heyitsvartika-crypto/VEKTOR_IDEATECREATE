import { useEffect, useState } from 'react';
import { SLIDES, STATUS_LABEL } from '../pitch/slides.js';

export default function Pitch() {
  const [i, setI] = useState(0);
  const s = SLIDES[i];

  useEffect(() => {
    const onKey = (e) => {
      if (e.key === 'ArrowRight') setI((n) => Math.min(n + 1, SLIDES.length - 1));
      if (e.key === 'ArrowLeft') setI((n) => Math.max(n - 1, 0));
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  return (
    <section>
      <div className="slide">
        <div className="slide-top">
          <span className={`chip status-${s.status}`}>{STATUS_LABEL[s.status]}</span>
          <span className="count">{i + 1} / {SLIDES.length}</span>
        </div>
        <h2 className="slide-title">{s.title}</h2>
        <p className="slide-kicker">{s.kicker}</p>
        <ul className="slide-points">{s.points.map((p, k) => <li key={k}>{p}</li>)}</ul>
        <div className="slide-note"><b>Speaker note:</b> {s.note}</div>
        {s.sources.length > 0 && (
          <div className="slide-src">Sources: {s.sources.map((x, k) => (
            <a key={k} href={x.url} target="_blank" rel="noreferrer">{x.label}</a>
          ))}</div>
        )}
      </div>
      <div className="slide-nav">
        <button className="ghost" disabled={i === 0} onClick={() => setI(i - 1)}>&larr; Back</button>
        <div className="dots">{SLIDES.map((x, k) => <button key={x.id} className={k === i ? 'on' : ''} aria-label={x.title} onClick={() => setI(k)} />)}</div>
        <button className="primary" disabled={i === SLIDES.length - 1} onClick={() => setI(i + 1)}>Next &rarr;</button>
      </div>
      <p className="note">Edit <code>src/pitch/slides.js</code> to change the pitch. Use the arrow keys to move between slides.</p>
    </section>
  );
}
