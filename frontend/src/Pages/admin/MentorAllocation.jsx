import React from 'react';
import { Wand2, Sparkles, Building2, Users, Clock3 } from 'lucide-react';

// ---- Smart mentor-mentee matching (profile matching: department fit + workload balance) ----
// Scoring and capacity rules are intentionally unchanged.
export const matchMentors = (student, mentors, students, defCap) => mentors.filter((m) => !m.suspended).map((m) => {
  const load = students.filter((x) => x.mentorEmail === m.email && x.email !== student.email).length;
  const cap = Number(m.capacity || defCap || 8);
  if (load >= cap) return null;
  const sd = (student.department || '').toLowerCase().trim();
  const md = (m.department || '').toLowerCase().trim();
  const deptMatch = !!(sd && md && (sd === md || sd.includes(md) || md.includes(sd)));
  const score = Math.min(100, Math.round((deptMatch ? 55 : 0) + (1 - load / cap) * 35 + ((m.availability || m.startTime) ? 10 : 5)));
  return { mentor: m, score, load, cap, deptMatch, reasons: [deptMatch ? 'Same department' : 'Different department', `${cap - load} open slot${cap - load === 1 ? '' : 's'}`] };
}).filter(Boolean).sort((a, b) => b.score - a.score);

export default function MentorAllocation({ students, mentors, defCap, onAssign, onAutoAssign, cardStyle, cardTitleStyle, btnPrimary, btnGhost, badge }) {
  const unassigned = students.filter((s) => !s.mentorEmail);
  const plan = () => {
    const sim = students.map((s) => ({ ...s }));
    const out = [];
    sim.filter((s) => !s.mentorEmail).forEach((s) => {
      const best = matchMentors(s, mentors, sim, defCap)[0];
      if (best) { s.mentorEmail = best.mentor.email; out.push([s.email, best.mentor.email]); }
    });
    return out;
  };

  return (
    <section className="murabbi-smart-match" style={cardStyle}>
      <style>{`
        .murabbi-smart-match{display:flex;flex-direction:column;gap:15px;animation:murabbiMatchEnter .35s ease both}
        .murabbi-match-banner{display:flex;align-items:center;justify-content:space-between;gap:14px;flex-wrap:wrap;padding:18px 20px;border-radius:15px;background:linear-gradient(112deg,#0d3b29 0%,#0e3f2d 100%);border:1px solid rgba(243,198,63,.32);box-shadow:0 10px 25px rgba(6,48,32,.16);transition:transform .25s ease,box-shadow .25s ease,border-color .25s ease}
        .murabbi-match-banner:hover{transform:translateY(-2px);box-shadow:0 14px 30px rgba(6,48,32,.21);border-color:rgba(243,198,63,.58)}
        .murabbi-match-banner h3{margin:0!important;color:#fff!important;font-size:19px;font-weight:900;line-height:1.25;letter-spacing:-.02em}
        .murabbi-match-banner p{margin:6px 0 0!important;color:#e2ece6!important;font-size:12px;line-height:1.55}
        .murabbi-match-icon{width:42px;height:42px;flex:0 0 42px;display:grid;place-items:center;border-radius:12px;color:#f3c63f;background:rgba(243,198,63,.13);border:1px solid rgba(243,198,63,.3)}
        .murabbi-match-title-wrap{display:flex;align-items:center;gap:12px;min-width:0;flex:1 1 280px}
        .murabbi-match-action{display:inline-flex;align-items:center;justify-content:center;gap:7px;min-height:40px;padding:9px 14px;border:1px solid #f3c63f!important;border-radius:10px;background:#f3c63f!important;color:#173b2b!important;font-weight:850;white-space:normal;cursor:pointer;transition:transform .2s ease,box-shadow .2s ease,opacity .2s ease}
        .murabbi-match-action:hover:not(:disabled){transform:translateY(-2px);box-shadow:0 7px 18px rgba(0,0,0,.18)}
        .murabbi-match-action:disabled{opacity:.55;cursor:not-allowed}
        .murabbi-match-explainer{margin:0;color:#52665f;font-size:12px;line-height:1.65}
        .murabbi-match-status{display:flex;align-items:center;gap:9px;padding:12px 14px;border:1px solid #b7e2ca;border-radius:11px;background:#effaf3;color:#17613e;font-size:13px;font-weight:750}
        .murabbi-match-status.muted{border-color:#dbe7e1;background:#f7faf8;color:#52665f}
        .murabbi-match-student{display:flex;align-items:center;justify-content:space-between;gap:14px;flex-wrap:wrap;padding:14px;border:1px solid #dbe7e1;border-radius:13px;background:#fbfdfb;transition:transform .22s ease,border-color .22s ease,box-shadow .22s ease}
        .murabbi-match-student:hover{transform:translateY(-2px);border-color:#a8cdb8;box-shadow:0 8px 20px rgba(11,59,46,.07)}
        .murabbi-match-student-name{color:#123d2e;font-size:13px;font-weight:850;overflow-wrap:anywhere}
        .murabbi-match-student-meta{margin-top:4px;color:#64766d;font-size:11px;line-height:1.5;overflow-wrap:anywhere}
        .murabbi-match-options{display:flex;gap:9px;flex:1 1 380px;justify-content:flex-end;flex-wrap:wrap}
        .murabbi-match-option{min-width:190px;max-width:100%;padding:10px 12px;border:1px solid #cbdcd2;border-radius:11px;background:#fff;color:#24483a;text-align:left;cursor:pointer;transition:transform .2s ease,border-color .2s ease,box-shadow .2s ease}
        .murabbi-match-option:hover{transform:translateY(-2px);border-color:#0d8873;box-shadow:0 6px 15px rgba(11,59,46,.09)}
        .murabbi-match-option.best{border-color:#0d8873;background:#f0faf4}
        .murabbi-match-option:focus-visible,.murabbi-match-action:focus-visible{outline:3px solid rgba(243,198,63,.7);outline-offset:2px}
        .murabbi-match-option-name{font-size:12px;font-weight:850;color:#173b2b;overflow-wrap:anywhere}
        .murabbi-match-score{display:inline-flex;align-items:center;justify-content:center;min-width:43px;padding:3px 7px;border-radius:7px;background:#d9f2e3;color:#075b3b;font-size:11px;font-weight:900;font-variant-numeric:tabular-nums}
        .murabbi-match-reasons{display:flex;gap:6px;flex-wrap:wrap;margin-top:7px}
        .murabbi-match-reason{display:inline-flex;align-items:center;gap:4px;padding:4px 6px;border-radius:6px;background:#f0f5f2;color:#536b60;font-size:10px;font-weight:700}
        .murabbi-match-no-fit{padding:8px 10px;border-radius:8px;background:#fff1f2;color:#b42332;font-size:11px;font-weight:800}
        @keyframes murabbiMatchEnter{from{opacity:0;transform:translateY(7px)}to{opacity:1;transform:translateY(0)}}
        @media(max-width:620px){.murabbi-match-banner{padding:16px}.murabbi-match-title-wrap{flex-basis:100%}.murabbi-match-action{width:100%}.murabbi-match-options{flex-basis:100%;justify-content:stretch}.murabbi-match-option{flex:1 1 100%;min-width:0}.murabbi-match-student{align-items:flex-start}}
        @media(prefers-reduced-motion:reduce){.murabbi-smart-match,.murabbi-match-banner,.murabbi-match-action,.murabbi-match-student,.murabbi-match-option{animation:none!important;transition:none!important}.murabbi-match-banner:hover,.murabbi-match-student:hover,.murabbi-match-option:hover,.murabbi-match-action:hover{transform:none!important}}
      `}</style>

      <header className="murabbi-match-banner">
        <div className="murabbi-match-title-wrap">
          <span className="murabbi-match-icon"><Wand2 size={21} /></span>
          <div><h3>Smart mentor matching</h3><p>Profile-based recommendations with clear department-fit and capacity indicators.</p></div>
        </div>
        <button className="murabbi-match-action" type="button" disabled={!unassigned.length || !mentors.length} onClick={() => onAutoAssign(plan())}>
          <Sparkles size={15} /> Auto-assign all unassigned ({unassigned.length})
        </button>
      </header>

      <p className="murabbi-match-explainer">Each mentor is scored out of 100 on profile fit: department match (55), remaining capacity (35) and published availability (10). Auto-assign gives every unassigned student their best match and saves it to the database.</p>

      {unassigned.length === 0 && <div className="murabbi-match-status"><span>✓</span> Every student already has a mentor.</div>}
      {unassigned.length > 0 && mentors.length === 0 && <div className="murabbi-match-status muted">No mentors are registered yet.</div>}

      <div style={{ display: 'grid', gap: '10px' }}>
        {unassigned.map((s) => {
          const best = matchMentors(s, mentors, students, defCap).slice(0, 2);
          return (
            <article key={s.email} className="murabbi-match-student">
              <div style={{ minWidth: 0, flex: '1 1 180px' }}>
                <div className="murabbi-match-student-name">{s.fullName}</div>
                <div className="murabbi-match-student-meta">{s.department || 'No department'} · {s.semester || 'Semester not set'}</div>
              </div>
              <div className="murabbi-match-options">
                {best.length === 0 && <span className="murabbi-match-no-fit">No mentor with free capacity</span>}
                {best.map((b, i) => (
                  <button key={b.mentor.email} className={`murabbi-match-option${i === 0 ? ' best' : ''}`} type="button" onClick={() => onAssign(s.email, b.mentor.email)} title={b.reasons.join(' · ')}>
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px' }}>
                      <span className="murabbi-match-option-name">{i === 0 && '★ '}{b.mentor.fullName}</span>
                      <span className="murabbi-match-score">{b.score}%</span>
                    </div>
                    <div className="murabbi-match-reasons">
                      <span className="murabbi-match-reason"><Building2 size={11}/>{b.deptMatch ? 'Department match' : 'Department differs'}</span>
                      <span className="murabbi-match-reason"><Users size={11}/>{b.cap - b.load}/{b.cap} slots free</span>
                      <span className="murabbi-match-reason"><Clock3 size={11}/>{(b.mentor.availability || b.mentor.startTime) ? 'Availability set' : 'Availability limited'}</span>
                    </div>
                  </button>
                ))}
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
}
