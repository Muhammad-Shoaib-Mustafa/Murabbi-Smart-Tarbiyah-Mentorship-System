
import React, { useState } from 'react';
import { Building2, GraduationCap, HeartHandshake } from 'lucide-react';

export default function Analytics({
  students, statsOf, riskOf, RISK_COLORS, sessions, programs, participation, createdOf,
  thStyle, tdStyle, cardStyle, cardTitleStyle, inputStyle, btnGhost,
  metricLabelStyle, metricValueStyle, badge, ExportBarComponent: ExportBar,
}) {
  const [q, setQ] = useState('');
  const [dept, setDept] = useState('all');
  const [risk, setRisk] = useState('all');
  const [gs, setGs] = useState('all');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [prog, setProg] = useState('all');

  const depts = [...new Set(students.map((s) => (s.department || 'Not specified').trim()))].sort();

  const rows = students.map((s) => ({
    s,
    st: statsOf(s.email),
    d: (s.department || 'Not specified').trim()
  })).filter(({ s, st, d }) => {
    if (q && !`${s.fullName} ${s.rollNo || ''} ${s.email}`.toLowerCase().includes(q.toLowerCase())) return false;
    if (dept !== 'all' && d !== dept) return false;
    if (risk !== 'all' && riskOf(st) !== risk) return false;
    if (gs === 'pending' && !st.pending) return false;
    if (gs === 'missed' && !st.missed) return false;
    if (gs === 'done' && !st.done) return false;

    const c = createdOf(s);
    if (from && c && c < from) return false;
    if (to && c && c > to) return false;
    return true;
  });

  const byDept = {};
  rows.forEach(({ s, st, d }) => {
    const b = (byDept[d] = byDept[d] || {
      n: 0,
      mentored: 0,
      score: 0,
      risk: 0,
      done: 0,
      total: 0,
      sessions: 0
    });

    b.n++;
    if (s.mentorEmail) b.mentored++;
    b.score += st.score;
    if (riskOf(st) === 'At-Risk') b.risk++;
    b.done += st.done;
    b.total += st.total;
    b.sessions += st.attended;
  });

  const deptRows = Object.entries(byDept).map(([d, b]) => [
    d,
    b.n,
    `${Math.round(b.mentored / b.n * 100)}%`,
    `${Math.round(b.score / b.n)}%`,
    `${b.done}/${b.total}`,
    b.risk,
    b.sessions
  ]);

  const deptHead = [
    'Department',
    'Students',
    'Mentored',
    'Avg goal completion',
    'Goals done/total',
    'At-risk students',
    'Sessions completed'
  ];

  const stuHead = [
    'Student',
    'Roll No',
    'Department',
    'Goals done',
    'Score %',
    'Risk',
    'Sessions completed'
  ];

  const stuRows = rows.map(({ s, st, d }) => [
    s.fullName,
    s.rollNo || '',
    d,
    `${st.done}/${st.total}`,
    st.score,
    riskOf(st),
    st.attended
  ]);

  const recs = (Array.isArray(participation) ? participation : [])
    .filter((r) => prog === 'all' || r.programId === prog || r.programTitle === prog);

  const recHead = [
    'Student',
    'Initiative',
    'Category',
    'Joined',
    'Attendance',
    'Hours'
  ];

  const recRows = recs.map((r) => [
    r.studentName || r.studentEmail,
    r.programTitle,
    (programs.find((p) => p.id === r.programId) || {}).category || '',
    new Date(r.joinedAt).toLocaleDateString(),
    r.status || 'Registered',
    r.hours || 0
  ]);

  const avg = rows.length
    ? Math.round(rows.reduce((a, r) => a + r.st.score, 0) / rows.length)
    : 0;

  const th = (h) => <th key={h} className="ra-table-th">{h}</th>;

  const sectionHeading = (Icon, title, description, exportNode) => (
    <div className="ra-section-heading">
      <div className="ra-section-heading-copy">
        <span className="ra-section-icon">
          <Icon size={21} strokeWidth={2.2} />
        </span>

        <div className="ra-section-heading-text">
          <div className="ra-eyebrow">MURABBI REPORTING</div>
          <h3>{title}</h3>
          {description && <p>{description}</p>}
        </div>
      </div>

      {exportNode && (
        <div className="ra-export-actions">
          {exportNode}
        </div>
      )}
    </div>
  );

  return (
    <div
      className="ra-page"
      style={{
        display: 'flex',
        flexDirection: 'column',
        gap: '18px'
      }}
    >
      <style>{`
        .ra-page {
          width: 100%;
        }

        .ra-main-heading,
        .ra-section-heading {
          color: #fff;
          background: linear-gradient(
            118deg,
            #0d3b29 0%,
            #0e3f2d 58%,
            #12513a 100%
          );
          border: 1px solid rgba(243,198,63,.38);
          border-radius: 17px;
          box-shadow: 0 12px 28px rgba(8,48,34,.14);
        }

        .ra-main-heading {
          padding: 22px 24px;
          position: relative;
          overflow: hidden;
        }

        .ra-main-heading:after {
          content: '';
          position: absolute;
          width: 210px;
          height: 210px;
          right: -65px;
          top: -125px;
          border: 1px solid rgba(243,198,63,.2);
          border-radius: 50%;
          box-shadow:
            0 0 0 22px rgba(243,198,63,.035),
            0 0 0 46px rgba(243,198,63,.025);
          pointer-events: none;
        }

        .ra-eyebrow {
          color: #f3c63f;
          font-size: 10px;
          font-weight: 900;
          letter-spacing: .15em;
          line-height: 1.4;
          text-transform: uppercase;
        }

        .ra-main-heading h2 {
          margin: 5px 0 0;
          color: #fff !important;
          font-size: clamp(21px,2.2vw,26px);
          line-height: 1.2;
          font-weight: 850;
          letter-spacing: -.02em;
        }

        .ra-main-heading p {
          margin: 7px 0 0;
          color: #e2ece6 !important;
          font-size: 13px;
          line-height: 1.65;
          max-width: 780px;
        }

        .ra-filter-panel {
          padding: 16px;
          background: #fff;
          border: 1px solid #dce8e1;
          border-radius: 15px;
          box-shadow: 0 5px 16px rgba(10,52,38,.045);
        }

        .ra-filter-grid {
          display: grid;
          grid-template-columns: minmax(180px,1.4fr) repeat(3,minmax(130px,1fr));
          gap: 10px;
        }

        .ra-filter-grid input,
        .ra-filter-grid select,
        .ra-date-controls input {
          min-width: 0;
        }

        .ra-date-controls {
          display: flex;
          gap: 10px;
          align-items: center;
          flex-wrap: wrap;
          margin-top: 10px;
        }

        .ra-date-label {
          color: #52665f;
          font-size: 12px;
          font-weight: 800;
        }

        .ra-metrics {
          display: grid;
          grid-template-columns: repeat(auto-fit,minmax(165px,1fr));
          gap: 13px;
        }

        .ra-metric-card {
          position: relative;
          overflow: hidden;
          min-height: 106px;
          padding: 15px 16px;
          border: 1px solid #d8e6de;
          border-radius: 15px;
          background: linear-gradient(145deg,#fff 0%,#f5faf6 100%);
          box-shadow: 0 5px 15px rgba(10,52,38,.055);
          transition: all .3s ease;
          animation: raMetricIn .48s ease both;
        }

        .ra-metric-card:before {
          content: '';
          position: absolute;
          left: 0;
          top: 0;
          bottom: 0;
          width: 4px;
          background: linear-gradient(180deg,#f3c63f,#0e6a4a);
        }

        .ra-metric-card:after {
          content: '';
          position: absolute;
          right: -27px;
          top: -34px;
          width: 95px;
          height: 95px;
          border-radius: 50%;
          background: radial-gradient(
            circle,
            rgba(14,106,74,.09),
            rgba(14,106,74,0) 70%
          );
          pointer-events: none;
        }

        .ra-metric-card:nth-child(2) {
          animation-delay: 70ms;
        }

        .ra-metric-card:nth-child(3) {
          animation-delay: 140ms;
        }

        .ra-metric-card:nth-child(4) {
          animation-delay: 210ms;
        }

        .ra-metric-card:hover {
          transform: translateY(-4px);
          border-color: #b7d3c2;
          box-shadow: 0 13px 25px rgba(10,52,38,.11);
        }

        .ra-metric-label {
          color: #597168;
          font-size: 11px;
          font-weight: 800;
          letter-spacing: .045em;
          text-transform: uppercase;
        }

        .ra-metric-value {
          position: relative;
          z-index: 1;
          margin-top: 8px;
          color: #0d3b29;
          font-size: 29px;
          line-height: 1;
          font-weight: 900;
          letter-spacing: -.035em;
          font-variant-numeric: tabular-nums;
        }

        .ra-section-heading {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 14px;
          padding: 15px 17px;
        }

        .ra-section-heading-copy {
          display: flex;
          align-items: center;
          gap: 12px;
          min-width: 0;
        }

        .ra-section-icon {
          width: 43px;
          height: 43px;
          flex: 0 0 43px;
          display: grid;
          place-items: center;
          border-radius: 13px;
          color: #f3c63f;
          background: rgba(243,198,63,.12);
          border: 1px solid rgba(243,198,63,.4);
        }

        .ra-section-heading-text {
          min-width: 0;
        }

        .ra-section-heading-text h3 {
          margin: 3px 0 0;
          color: #fff !important;
          font-size: 17px;
          line-height: 1.3;
          font-weight: 850;
        }

        .ra-section-heading-text p {
          margin: 4px 0 0;
          color: #e2ece6 !important;
          font-size: 11px;
          line-height: 1.45;
        }

        .ra-export-actions {
          flex: 0 0 auto;
        }

        .ra-export-actions > div {
          justify-content: flex-end;
        }

        .ra-table-panel {
          padding: 14px 16px 16px;
          background: #fff;
          border: 1px solid #dce8e1;
          border-radius: 15px;
          box-shadow: 0 5px 16px rgba(10,52,38,.045);
        }

        .ra-table-wrap {
          overflow-x: auto;
          border: 1px solid #e3ece7;
          border-radius: 11px;
        }

        .ra-table {
          width: 100%;
          min-width: 680px;
          border-collapse: separate;
          border-spacing: 0;
          font-size: 12.5px;
          text-align: left;
        }

        .ra-table thead {
          background: #eaf3ed;
        }

        .ra-table-th {
          padding: 13px 12px;
          color: #164b38;
          background: #eaf3ed;
          font-size: 10.5px;
          line-height: 1.35;
          font-weight: 900;
          letter-spacing: .035em;
          white-space: nowrap;
          border-bottom: 1px solid #d2e2d8;
        }

        .ra-table td {
          padding: 12px;
          color: #36554b;
          line-height: 1.5;
          vertical-align: middle;
          border-bottom: 1px solid #e8efeb;
        }

        .ra-table tbody tr:last-child td {
          border-bottom: 0;
        }

        .ra-table tbody tr {
          transition: background-color .2s ease;
        }

        .ra-table tbody tr:hover {
          background: #f4faf6;
        }

        .ra-empty {
          padding: 24px !important;
          text-align: center;
          color: #71847b !important;
        }

        @keyframes raMetricIn {
          from {
            opacity: 0;
            transform: translateY(13px);
          }
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }

        @media(max-width:760px) {
          .ra-filter-grid {
            grid-template-columns: 1fr 1fr;
          }

          .ra-section-heading {
            align-items: flex-start;
            flex-direction: column;
          }

          .ra-export-actions {
            width: 100%;
          }

          .ra-export-actions > div {
            justify-content: flex-start;
          }
        }

        @media(max-width:480px) {
          .ra-filter-grid {
            grid-template-columns: 1fr;
          }

          .ra-main-heading {
            padding: 18px;
          }

          .ra-date-controls input {
            flex: 1 1 130px;
            width: auto !important;
          }
        }

        @media(prefers-reduced-motion:reduce) {
          .ra-metric-card {
            animation: none;
            transition: none;
          }

          .ra-metric-card:hover {
            transform: none;
          }
        }
      `}</style>

      {/* 1. Main page heading */}
      <header className="ra-main-heading">
        <div className="ra-eyebrow">
          ADMINISTRATOR PORTAL · INSIGHTS
        </div>

        <h2 style={{ color: '#ffffff' }}>
          Reports &amp; analytics
        </h2>

        <p>
          Department-wise analytics, student progress and community participation.
          Export any table for official use.
        </p>
      </header>

      {/* 2. Filters — original controls and handlers preserved */}
      <section className="ra-filter-panel">
        <div className="ra-filter-grid">
          <input
            style={inputStyle}
            placeholder="Search student, roll no, email..."
            value={q}
            onChange={(e) => setQ(e.target.value)}
          />

          <select
            style={inputStyle}
            value={dept}
            onChange={(e) => setDept(e.target.value)}
          >
            <option value="all">All departments</option>
            {depts.map((d) => <option key={d}>{d}</option>)}
          </select>

          <select
            style={inputStyle}
            value={risk}
            onChange={(e) => setRisk(e.target.value)}
          >
            <option value="all">All risk levels</option>
            <option>At-Risk</option>
            <option>Moderate</option>
            <option>Low</option>
            <option>New</option>
          </select>

          <select
            style={inputStyle}
            value={gs}
            onChange={(e) => setGs(e.target.value)}
          >
            <option value="all">Any goal status</option>
            <option value="pending">Has pending goals</option>
            <option value="missed">Has missed goals</option>
            <option value="done">Has completed goals</option>
          </select>
        </div>

        <div className="ra-date-controls">
          <span className="ra-date-label">Registered between</span>

          <input
            type="date"
            style={{ ...inputStyle, width: '160px' }}
            value={from}
            onChange={(e) => setFrom(e.target.value)}
          />

          <input
            type="date"
            style={{ ...inputStyle, width: '160px' }}
            value={to}
            onChange={(e) => setTo(e.target.value)}
          />

          <button
            type="button"
            style={btnGhost}
            onClick={() => {
              setQ('');
              setDept('all');
              setRisk('all');
              setGs('all');
              setFrom('');
              setTo('');
            }}
          >
            Clear filters
          </button>
        </div>
      </section>

      {/* 3. Summary metrics */}
      <section className="ra-metrics" aria-label="Report summary metrics">
        {[
          ['Students in view', rows.length],
          ['Avg goal completion', avg + '%'],
          ['At-risk students', rows.filter((r) => riskOf(r.st) === 'At-Risk').length],
          ['Departments', deptRows.length]
        ].map(([k, v]) => (
          <div key={k} className="ra-metric-card">
            <div className="ra-metric-label">{k}</div>
            <div className="ra-metric-value">{v}</div>
          </div>
        ))}
      </section>

      {/* 4. Department reports */}
      <section>
        {sectionHeading(
          Building2,
          'Department reports',
          'Department-level student progress and completed mentorship sessions.',
          <ExportBar
            name="department-report"
            title="Department Report"
            headers={deptHead}
            rows={deptRows}
          />
        )}

        <div className="ra-table-panel" style={{ marginTop: '10px' }}>
          <div className="ra-table-wrap">
            <table className="ra-table" style={{ minWidth: '760px' }}>
              <thead>
                <tr>{deptHead.map(th)}</tr>
              </thead>

              <tbody>
                {deptRows.length === 0 && (
                  <tr>
                    <td colSpan="7" className="ra-empty">
                      No data for these filters.
                    </td>
                  </tr>
                )}

                {deptRows.map((r) => (
                  <tr key={r[0]}>
                    {r.map((c, i) => (
                      <td
                        key={i}
                        style={{
                          fontWeight: i === 0 ? 800 : 500,
                          color: i === 0 ? '#164b38' : '#36554b'
                        }}
                      >
                        {c}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </section>

      {/* 5. Student progress report */}
      <section>
        {sectionHeading(
          GraduationCap,
          'Student progress report',
          'Individual goal completion, risk level and completed sessions.',
          <ExportBar
            name="student-progress"
            title="Student Progress Report"
            headers={stuHead}
            rows={stuRows}
          />
        )}

        <div className="ra-table-panel" style={{ marginTop: '10px' }}>
          <div className="ra-table-wrap">
            <table className="ra-table" style={{ minWidth: '760px' }}>
              <thead>
                <tr>{stuHead.map(th)}</tr>
              </thead>

              <tbody>
                {stuRows.length === 0 && (
                  <tr>
                    <td colSpan="7" className="ra-empty">
                      No students match.
                    </td>
                  </tr>
                )}

                {rows.map(({ s, st, d }) => {
                  const rk = riskOf(st);
                  const [rc, rbg] = RISK_COLORS[rk];

                  return (
                    <tr key={s.email}>
                      <td style={{ fontWeight: 800, color: '#164b38' }}>
                        {s.fullName}
                      </td>

                      <td>{s.rollNo || '—'}</td>
                      <td>{d}</td>
                      <td>{st.done}/{st.total}</td>

                      <td style={{ fontWeight: 800, color: '#08784e' }}>
                        {st.score}%
                      </td>

                      <td>
                        <span style={badge(rc, rbg)}>{rk}</span>
                      </td>

                      <td>{st.attended}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      </section>

      {/* 6. Community participation records */}
      <section>
        {sectionHeading(
          HeartHandshake,
          'Community participation records',
          'Student registrations, attendance and volunteer hours.',
          <ExportBar
            name="participation-records"
            title="Participation Records"
            headers={recHead}
            rows={recRows}
          />
        )}

        <div className="ra-table-panel" style={{ marginTop: '10px' }}>
          <select
            style={{
              ...inputStyle,
              maxWidth: '280px',
              marginBottom: '14px'
            }}
            value={prog}
            onChange={(e) => setProg(e.target.value)}
          >
            <option value="all">All initiatives</option>
            {programs.map((p) => (
              <option key={p.id} value={p.id}>
                {p.title}
              </option>
            ))}
          </select>

          <div className="ra-table-wrap">
            <table className="ra-table" style={{ minWidth: '650px' }}>
              <thead>
                <tr>{recHead.map(th)}</tr>
              </thead>

              <tbody>
                {recRows.length === 0 && (
                  <tr>
                    <td colSpan="6" className="ra-empty">
                      No participation records yet.
                    </td>
                  </tr>
                )}

                {recRows.map((r, i) => (
                  <tr key={i}>
                    {r.map((c, j) => (
                      <td
                        key={j}
                        style={{
                          fontWeight: j === 0 ? 800 : 500,
                          color: j === 0 ? '#164b38' : '#36554b'
                        }}
                      >
                        {c}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </section>
    </div>
  );
}
