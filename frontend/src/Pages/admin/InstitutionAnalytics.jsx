import React, { useCallback, useEffect, useState } from 'react';
import { BarChart3, Download, Printer, RefreshCw, Trophy, Building2, EyeOff } from 'lucide-react';
import { apiRequest } from '../../services/api';

const card = { background: '#fff', border: '1px solid #dbe7e1', borderRadius: 18, padding: 22, marginBottom: 20 };
const input = { padding: '10px 12px', border: '1px solid #cfe0d8', borderRadius: 10, fontSize: 13, fontFamily: 'inherit', background: '#fff' };
const th = { padding: '10px 12px', fontWeight: 700, textAlign: 'left' };
const td = { padding: '10px 12px', borderBottom: '1px solid #eef4f0' };
const smallButton = { display: 'inline-flex', alignItems: 'center', gap: 6, padding: '8px 12px', borderRadius: 10, border: '1px solid #cfe4d8', background: '#f2faf5', color: '#0b6b5c', fontWeight: 800, fontSize: 12, cursor: 'pointer', fontFamily: 'inherit' };

const SERIES = [
  { key: 'riskHigh', label: 'High risk alerts', color: '#b91c1c' },
  { key: 'riskMedium', label: 'Medium risk alerts', color: '#d97706' },
  { key: 'sessionsCompleted', label: 'Sessions completed', color: '#0b6b5c' },
  { key: 'goalsCompleted', label: 'Goals completed', color: '#005e84' },
];

const toCsv = (headers, rows) =>
  [headers, ...rows].map((row) => row.map((value) => `"${String(value ?? '').replace(/"/g, '""')}"`).join(',')).join('\n');

const downloadCsv = (name, headers, rows) => {
  const blob = new Blob([toCsv(headers, rows)], { type: 'text/csv;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `${name}.csv`;
  link.click();
  URL.revokeObjectURL(url);
};

function TrendChart({ trends }) {
  const max = Math.max(1, ...trends.flatMap((week) => SERIES.map((series) => week[series.key] || 0)));
  const width = 720;
  const height = 220;
  const pad = { left: 34, right: 10, top: 12, bottom: 34 };
  const groupWidth = (width - pad.left - pad.right) / Math.max(trends.length, 1);
  const barWidth = Math.max(4, (groupWidth - 10) / SERIES.length);
  const y = (value) => pad.top + (height - pad.top - pad.bottom) * (1 - value / max);
  const ticks = [0, Math.ceil(max / 2), max];

  return (
    <div>
      <svg viewBox={`0 0 ${width} ${height}`} role="img" aria-label="Weekly trends for risk alerts, sessions and goals" style={{ width: '100%', height: 'auto', display: 'block' }}>
        {ticks.map((tick) => (
          <g key={tick}>
            <line x1={pad.left} x2={width - pad.right} y1={y(tick)} y2={y(tick)} stroke="#e6eeea" />
            <text x={pad.left - 6} y={y(tick) + 4} fontSize="10" textAnchor="end" fill="#64766D">{tick}</text>
          </g>
        ))}
        {trends.map((week, index) => {
          const x0 = pad.left + index * groupWidth + 5;
          return (
            <g key={week.week}>
              {SERIES.map((series, s) => {
                const value = week[series.key] || 0;
                return (
                  <rect key={series.key} x={x0 + s * barWidth} y={y(value)} width={barWidth - 2} height={Math.max(0, y(0) - y(value))} rx="2" fill={series.color}>
                    <title>{`${series.label}, week of ${week.week}: ${value}`}</title>
                  </rect>
                );
              })}
              <text x={x0 + (barWidth * SERIES.length) / 2} y={height - 14} fontSize="10" textAnchor="middle" fill="#64766D">
                {new Date(`${week.week}T00:00:00`).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })}
              </text>
            </g>
          );
        })}
      </svg>
      <div style={{ display: 'flex', gap: 14, flexWrap: 'wrap', fontSize: 12, color: '#36554B', marginTop: 6 }}>
        {SERIES.map((series) => (
          <span key={series.key} style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
            <span style={{ width: 10, height: 10, borderRadius: 3, background: series.color }} />{series.label}
          </span>
        ))}
      </div>
    </div>
  );
}

/** Institution-wide analytics from MongoDB: KPIs, trends, mentor ranking and departments. */
export default function InstitutionAnalytics() {
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const [anonymize, setAnonymize] = useState(true);
  const [department, setDepartment] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const query = new URLSearchParams({ anonymize: String(anonymize) });
      if (department) query.set('department', department);
      setData(await apiRequest(`/analytics/overview?${query}`));
      setError('');
    } catch (err) {
      setError(err.message || 'Unable to load analytics.');
    } finally {
      setLoading(false);
    }
  }, [anonymize, department]);

  useEffect(() => { load(); }, [load]);

  const k = data?.kpis || {};
  const tiles = [
    ['Students', k.students, `${k.activeStudents || 0} active in the last 30 days`],
    ['Mentors', k.mentors, `${k.coordinators || 0} coordinators`],
    ['Students with a mentor', k.assignedStudents, k.students ? `${Math.round(((k.assignedStudents || 0) / k.students) * 100)}% assigned` : 'No students yet'],
    ['Average growth score', `${k.averageGrowthScore || 0}%`, `Goals completed in the last ${data?.growthWindowDays || 90} days`],
    ['At-risk students', k.atRiskStudents, `${k.highRiskStudents || 0} high severity`],
    ['Open risk alerts', k.openAlerts, `${k.escalatedAlerts || 0} escalated`],
    ['Sessions completed', k.sessionsCompleted, `${k.sessionsPending || 0} awaiting confirmation`],
    ['Pending counseling', k.counselingPending, 'Requests waiting for a reply'],
  ];

  return (
    <div className="murabbi-analytics-print" style={{ maxWidth: 1180 }}>
      <style>{`@media print{.murabbi-portal-sidebar,.murabbi-portal-topbar,.murabbi-analytics-controls{display:none!important}.murabbi-portal-content{overflow:visible!important}}`}</style>
      <section style={{ ...card, background: 'linear-gradient(135deg,#05202a,#0b4a44)', color: '#fff', border: 0 }}>
        <div style={{ fontSize: 11, letterSpacing: '.12em', fontWeight: 800, color: '#e6c06e' }}>ADMINISTRATOR PORTAL · INSTITUTIONAL ANALYTICS</div>
        <h2 style={{ margin: '8px 0 6px', fontSize: 24, color: '#fff' }}>University-level monitoring</h2>
        <p style={{ margin: 0, color: '#cfe4dc', fontSize: 13, maxWidth: 700, lineHeight: 1.55 }}>
          Live figures from the database. With anonymized view on, student names are replaced with neutral labels.
        </p>
        <div className="murabbi-analytics-controls" style={{ display: 'flex', gap: 10, flexWrap: 'wrap', marginTop: 16, alignItems: 'center' }}>
          <select aria-label="Department" style={input} value={department} onChange={(e) => setDepartment(e.target.value)}>
            <option value="">All departments</option>
            {(data?.departmentOptions || []).map((name) => <option key={name} value={name}>{name}</option>)}
          </select>
          <label style={{ display: 'inline-flex', alignItems: 'center', gap: 8, fontSize: 13, fontWeight: 700 }}>
            <input type="checkbox" checked={anonymize} onChange={(e) => setAnonymize(e.target.checked)} /> <EyeOff size={14} /> Anonymized view
          </label>
          <button type="button" onClick={load} style={smallButton}><RefreshCw size={14} /> Refresh</button>
          <button type="button" onClick={() => window.print()} style={smallButton}><Printer size={14} /> Print or save as PDF</button>
        </div>
      </section>

      {error && <div role="alert" style={{ marginBottom: 16, padding: '11px 14px', borderRadius: 10, background: '#fef2f2', color: '#b91c1c', fontWeight: 700, fontSize: 13 }}>{error}</div>}
      {loading && !data ? <p style={{ color: '#64766D' }}>Loading analytics…</p> : data && (
        <>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(200px,1fr))', gap: 14, marginBottom: 20 }}>
            {tiles.map(([label, value, sub]) => (
              <div key={label} style={{ ...card, marginBottom: 0, padding: 18 }}>
                <div style={{ fontSize: 12, color: '#64766D', fontWeight: 700 }}>{label}</div>
                <div style={{ fontSize: 28, fontWeight: 850, color: '#0a2a33', margin: '6px 0 4px' }}>{value ?? 0}</div>
                <div style={{ fontSize: 12, color: '#52665F' }}>{sub}</div>
              </div>
            ))}
          </div>

          <section style={card}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 12 }}>
              <BarChart3 size={18} color="#0b6b5c" />
              <h3 style={{ margin: 0, color: '#0a2a33', fontSize: 17 }}>Weekly trends (last 8 weeks)</h3>
            </div>
            <TrendChart trends={data.trends || []} />
          </section>

          <section style={card}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10, flexWrap: 'wrap', marginBottom: 12 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <Trophy size={18} color="#0b6b5c" />
                <h3 style={{ margin: 0, color: '#0a2a33', fontSize: 17 }}>Mentor performance ranking</h3>
              </div>
              <button type="button" style={smallButton} onClick={() => downloadCsv('murabbi-mentor-ranking',
                ['Rank', 'Mentor', 'Department', 'Students', 'Capacity', 'Completed sessions', 'Average rating', 'Average mentee growth %', 'Students at risk', 'Score'],
                data.mentorRanking.map((m) => [m.rank, m.name, m.department, m.assignedStudents, m.capacity, m.completedSessions, m.averageRating ?? '', m.averageMenteeGrowth, m.studentsAtRisk, m.score]))}><Download size={14} /> CSV</button>
            </div>
            <p style={{ margin: '0 0 12px', fontSize: 12, color: '#64766D' }}>Score out of 100: mentee growth score 50%, average session rating 30%, completed sessions per student 20%.</p>
            <div style={{ overflowX: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13, minWidth: 760 }}>
                <thead><tr style={{ background: '#005e84', color: '#fff' }}>{['Rank', 'Mentor', 'Department', 'Students', 'Sessions done', 'Avg. rating', 'Mentee growth', 'At risk', 'Score'].map((h) => <th key={h} style={th}>{h}</th>)}</tr></thead>
                <tbody>
                  {data.mentorRanking.length === 0 ? <tr><td colSpan={9} style={td}>No mentors yet.</td></tr> : data.mentorRanking.map((m) => (
                    <tr key={m.id}>
                      <td style={{ ...td, fontWeight: 800 }}>#{m.rank}</td>
                      <td style={td}><b style={{ color: '#0a2a33' }}>{m.name}</b>{!m.isActive && <div style={{ fontSize: 11, color: '#b91c1c' }}>Suspended</div>}</td>
                      <td style={td}>{m.department}</td>
                      <td style={td}>{m.assignedStudents}/{m.capacity}</td>
                      <td style={td}>{m.completedSessions}</td>
                      <td style={td}>{m.averageRating ?? 'No ratings'}</td>
                      <td style={td}>{m.averageMenteeGrowth}%</td>
                      <td style={td}>{m.studentsAtRisk}</td>
                      <td style={td}><b>{m.score}</b></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          <section style={card}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10, flexWrap: 'wrap', marginBottom: 12 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <Building2 size={18} color="#0b6b5c" />
                <h3 style={{ margin: 0, color: '#0a2a33', fontSize: 17 }}>Department analytics</h3>
              </div>
              <button type="button" style={smallButton} onClick={() => downloadCsv('murabbi-departments',
                ['Department', 'Students', 'Average growth %', 'At risk', 'Completed sessions'],
                data.departments.map((d) => [d.department, d.students, d.averageGrowthScore, d.atRisk, d.completedSessions]))}><Download size={14} /> CSV</button>
            </div>
            <div style={{ overflowX: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13, minWidth: 560 }}>
                <thead><tr style={{ background: '#005e84', color: '#fff' }}>{['Department', 'Students', 'Avg. growth score', 'At risk', 'Sessions completed'].map((h) => <th key={h} style={th}>{h}</th>)}</tr></thead>
                <tbody>
                  {data.departments.length === 0 ? <tr><td colSpan={5} style={td}>No students yet.</td></tr> : data.departments.map((d) => (
                    <tr key={d.department}>
                      <td style={{ ...td, fontWeight: 700 }}>{d.department}</td>
                      <td style={td}>{d.students}</td>
                      <td style={td}>{d.averageGrowthScore}%</td>
                      <td style={td}>{d.atRisk}</td>
                      <td style={td}>{d.completedSessions}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          <section style={card}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10, flexWrap: 'wrap', marginBottom: 12 }}>
              <h3 style={{ margin: 0, color: '#0a2a33', fontSize: 17 }}>Student growth {data.anonymized ? '(anonymized)' : ''}</h3>
              <button type="button" style={smallButton} onClick={() => downloadCsv('murabbi-student-growth',
                ['Student', 'Department', 'Growth score %', 'Goals in window', 'Completed sessions', 'Risk'],
                data.students.map((s) => [s.name, s.department, s.growthScore, s.goalsInWindow, s.completedSessions, s.risk]))}><Download size={14} /> CSV</button>
            </div>
            <div style={{ overflowX: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13, minWidth: 560 }}>
                <thead><tr style={{ background: '#005e84', color: '#fff' }}>{['Student', 'Department', 'Growth score', 'Goals (90 days)', 'Sessions completed', 'Risk'].map((h) => <th key={h} style={th}>{h}</th>)}</tr></thead>
                <tbody>
                  {data.students.length === 0 ? <tr><td colSpan={6} style={td}>No students yet.</td></tr> : data.students.map((s, index) => (
                    <tr key={s.id || index}>
                      <td style={{ ...td, fontWeight: 700 }}>{s.name}</td>
                      <td style={td}>{s.department}</td>
                      <td style={td}>{s.growthScore}%</td>
                      <td style={td}>{s.goalsInWindow}</td>
                      <td style={td}>{s.completedSessions}</td>
                      <td style={{ ...td, fontWeight: 700, color: s.risk === 'High' ? '#b91c1c' : s.risk === 'Medium' ? '#b45309' : '#047857' }}>{s.risk}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        </>
      )}
    </div>
  );
}
