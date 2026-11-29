import React, { useEffect } from 'react';
import { X, Search, FileText } from 'lucide-react';

export default function MetricDrilldown({ data, onClose }) {
  useEffect(() => {
    if (!data) return undefined;
    const onKeyDown = (event) => {
      if (event.key === 'Escape') onClose?.();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [data, onClose]);

  if (!data) return null;
  const records = Array.isArray(data.records) ? data.records : [];

  return (
    <div
      role="presentation"
      onMouseDown={(event) => { if (event.target === event.currentTarget) onClose?.(); }}
      style={{
        position: 'fixed', inset: 0, zIndex: 1200, padding: '22px',
        display: 'grid', placeItems: 'center', background: 'rgba(4,25,18,.62)',
        backdropFilter: 'blur(5px)', animation: 'murabbiDrillFade .18s ease both'
      }}
    >
      <style>{`
        @keyframes murabbiDrillFade { from { opacity:0 } to { opacity:1 } }
        @keyframes murabbiDrillUp { from { opacity:0; transform:translateY(12px) scale(.99) } to { opacity:1; transform:translateY(0) scale(1) } }
        .murabbi-drill-scroll::-webkit-scrollbar{width:8px}
        .murabbi-drill-scroll::-webkit-scrollbar-thumb{background:#cbdcd1;border-radius:20px}
        @media(prefers-reduced-motion:reduce){.murabbi-drill-modal{animation:none!important}}
      `}</style>
      <section
        className="murabbi-drill-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="murabbi-drill-title"
        style={{
          width: 'min(850px, 100%)', maxHeight: 'min(82vh, 820px)', display: 'flex',
          flexDirection: 'column', overflow: 'hidden', background: '#f8fbf9',
          border: '1px solid rgba(243,198,79,.65)', borderRadius: '19px',
          boxShadow: '0 25px 80px rgba(0,0,0,.28)', animation: 'murabbiDrillUp .22s ease both'
        }}
      >
        <header style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 14, padding: '19px 22px', color: '#fff', background: 'linear-gradient(120deg,#0d3b29,#0e3f2d)', borderBottom: '1px solid rgba(243,198,79,.35)' }}>
          <div style={{ minWidth: 0 }}>
            <div style={{ color: '#f3c63f', fontSize: 10, fontWeight: 900, letterSpacing: '.14em' }}>ADMINISTRATOR · RECORD DETAILS</div>
            <h2 id="murabbi-drill-title" style={{ margin: '5px 0 0', color: '#fff', fontSize: 21, lineHeight: 1.25, fontWeight: 850 }}>{data.title}</h2>
            <p style={{ margin: '5px 0 0', color: '#e2ece6', fontSize: 12 }}>{data.count} {data.count === 1 ? 'record' : 'records'} in this category</p>
          </div>
          <button type="button" onClick={onClose} aria-label="Close details" style={{ width: 38, height: 38, flex: '0 0 38px', display: 'grid', placeItems: 'center', border: '1px solid rgba(255,255,255,.25)', borderRadius: 11, background: 'rgba(255,255,255,.1)', color: '#fff', cursor: 'pointer' }}><X size={19}/></button>
        </header>
        <div className="murabbi-drill-scroll" style={{ padding: 18, overflowY: 'auto' }}>
          {records.length === 0 ? (
            <div style={{ padding: '42px 20px', textAlign: 'center', color: '#63776d', background: '#fff', border: '1px dashed #cbdcd1', borderRadius: 13 }}>
              <Search size={25} style={{ marginBottom: 9, color: '#0e7651' }}/>
              <div style={{ color: '#164b38', fontWeight: 850 }}>No records to display</div>
              <p style={{ margin: '6px 0 0', fontSize: 12 }}>There are currently no records in this category.</p>
            </div>
          ) : (
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(245px,1fr))', gap: 11 }}>
              {records.map((record, index) => (
                <article key={`${record.subtitle || record.title}-${index}`} style={{ minWidth: 0, padding: 14, background: '#fff', border: '1px solid #dce9e1', borderRadius: 13, boxShadow: '0 4px 12px rgba(10,52,38,.045)' }}>
                  <div style={{ display: 'flex', alignItems: 'flex-start', gap: 9 }}>
                    <span style={{ width: 32, height: 32, flex: '0 0 32px', display: 'grid', placeItems: 'center', color: '#0e6848', background: '#eaf4ed', border: '1px solid #d8e8dc', borderRadius: 10 }}><FileText size={16}/></span>
                    <div style={{ minWidth: 0 }}>
                      <h3 style={{ margin: 0, color: '#164b38', fontSize: 13, fontWeight: 850, lineHeight: 1.4, overflowWrap: 'anywhere' }}>{record.title || 'Record'}</h3>
                      {record.subtitle && <p style={{ margin: '3px 0 0', color: '#6a7c73', fontSize: 11, overflowWrap: 'anywhere' }}>{record.subtitle}</p>}
                    </div>
                  </div>
                  {Array.isArray(record.details) && record.details.length > 0 && (
                    <div style={{ display: 'grid', gap: 6, marginTop: 12, paddingTop: 10, borderTop: '1px solid #edf2ee' }}>
                      {record.details.map((line, lineIndex) => (
                        <p key={lineIndex} style={{ margin: 0, color: '#496257', fontSize: 11, lineHeight: 1.5, overflowWrap: 'anywhere' }}>{line}</p>
                      ))}
                    </div>
                  )}
                </article>
              ))}
            </div>
          )}
        </div>
        <footer style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12, padding: '12px 19px', background: '#fff', borderTop: '1px solid #e2ece6' }}>
          <span style={{ color: '#718279', fontSize: 11 }}>Showing the records currently loaded in the administrator portal.</span>
          <button type="button" onClick={onClose} style={{ padding: '9px 15px', border: '1px solid #0d3b29', borderRadius: 9, background: '#0d3b29', color: '#fff', fontSize: 12, fontWeight: 800, cursor: 'pointer' }}>Close</button>
        </footer>
      </section>
    </div>
  );
}
