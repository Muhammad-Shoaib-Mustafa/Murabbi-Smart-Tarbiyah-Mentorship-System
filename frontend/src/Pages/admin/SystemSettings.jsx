import React from 'react';
import {
  Settings, Building2, Clock3, UsersRound, ShieldCheck, Info,
  BellRing, Send, Users, GraduationCap, Mail
} from 'lucide-react';

export default function SystemSettings({
  settings,
  onChange,
  onSave,
  inputStyle,
  btnPrimary,
  notificationDraft = { title: '', message: '', channel: 'in-app', audience: 'both' },
  onNotificationChange = () => {},
  onSendNotification = () => {},
}) {
  const update = (key, value) => onChange((previous) => ({ ...previous, [key]: value }));
  const updateNotification = (key, value) => onNotificationChange((previous) => ({ ...previous, [key]: value }));
  const fieldLabel = { display: 'block', marginBottom: 7, color: '#36554b', fontSize: 12, fontWeight: 850 };
  const fieldWrap = { display: 'grid', gap: 7 };

  return (
    <div className="murabbi-settings-page" style={{ display: 'flex', flexDirection: 'column', gap: 17 }}>
      <style>{`
        @keyframes murabbiSettingsIn{from{opacity:0;transform:translateY(10px)}to{opacity:1;transform:translateY(0)}}
        .murabbi-settings-panel{animation:murabbiSettingsIn .42s ease both}
        .murabbi-settings-field{transition:border-color .2s ease,box-shadow .2s ease}
        .murabbi-settings-field:focus{outline:none;border-color:#0e7651!important;box-shadow:0 0 0 3px rgba(14,118,81,.12)}
        .murabbi-settings-save{transition:transform .2s ease,box-shadow .2s ease}
        .murabbi-settings-save:hover{transform:translateY(-2px);box-shadow:0 9px 18px rgba(13,59,41,.18)}
        .murabbi-settings-heading{color:#fff;background:linear-gradient(120deg,#0d3b29,#0e3f2d);border:1px solid rgba(243,198,63,.4);border-radius:17px;box-shadow:0 10px 25px rgba(8,48,34,.13)}
        .murabbi-settings-heading h2,.murabbi-settings-heading h3{color:#fff!important}
        .murabbi-settings-heading p{color:#e2ece6!important}
        .murabbi-notice-input:focus{outline:none;border-color:#0e7651!important;box-shadow:0 0 0 3px rgba(14,118,81,.12)}
        .murabbi-notice-send{transition:transform .2s ease,box-shadow .2s ease}
        .murabbi-notice-send:hover{transform:translateY(-2px);box-shadow:0 9px 18px rgba(13,59,41,.18)}
        @media(max-width:620px){.murabbi-settings-grid{grid-template-columns:1fr!important}.murabbi-notice-grid{grid-template-columns:1fr!important}}
        @media(prefers-reduced-motion:reduce){.murabbi-settings-panel,.murabbi-settings-save,.murabbi-notice-send{animation:none;transition:none}}
      `}</style>

      <header className="murabbi-settings-heading" style={{ padding: '22px 24px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <span style={{ width: 43, height: 43, flex: '0 0 43px', display: 'grid', placeItems: 'center', color: '#f3c63f', border: '1px solid rgba(243,198,63,.45)', borderRadius: 13, background: 'rgba(243,198,63,.12)' }}><Settings size={22}/></span>
          <div>
            <div style={{ color: '#f3c63f', fontSize: 10, fontWeight: 900, letterSpacing: '.15em' }}>ADMINISTRATION · CONFIGURATION</div>
            <h2 style={{ margin: '4px 0 0', color: '#fff', fontSize: 24, lineHeight: 1.2, fontWeight: 900 }}>System Settings</h2>
          </div>
        </div>
        <p style={{ margin: '10px 0 0', maxWidth: 780, color: '#e2ece6', fontSize: 13, lineHeight: 1.65 }}>
          Centralize institution and portal rules, default mentorship capacity, session preferences, risk thresholds and operational controls so administrators can keep Murabbi consistent across the institution.
        </p>
      </header>

      <div className="murabbi-settings-panel" style={{ display: 'flex', alignItems: 'flex-start', gap: 10, padding: 14, border: '1px solid #e8d69c', borderRadius: 12, background: '#fff9e9', color: '#6c5420' }}>
        <Info size={18} style={{ flex: '0 0 auto', marginTop: 1, color: '#a87912' }}/>
        <p style={{ margin: 0, fontSize: 12, lineHeight: 1.6 }}>
          <strong>Why these settings matter:</strong> institution details identify the portal, capacity controls guide mentor allocation, session length provides a scheduling default, and maintenance mode is an operational flag for administrators.
        </p>
      </div>

      <form onSubmit={onSave} className="murabbi-settings-panel" style={{ padding: 20, border: '1px solid #dce9e1', borderRadius: 16, background: '#fff', boxShadow: '0 6px 18px rgba(10,52,38,.055)' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 9, marginBottom: 17 }}>
          <Building2 size={19} color="#0e7651"/>
          <h3 style={{ margin: 0, color: '#164b38', fontSize: 16, fontWeight: 900 }}>Institution & portal preferences</h3>
        </div>
        <div style={fieldWrap}>
          <label style={fieldLabel} htmlFor="murabbi-institution-name">Institution name</label>
          <input id="murabbi-institution-name" className="murabbi-settings-field" style={{ ...inputStyle, width: '100%', boxSizing: 'border-box' }} value={settings.institution || ''} onChange={(event) => update('institution', event.target.value)} maxLength={120} required />
        </div>
        <div className="murabbi-settings-grid" style={{ display: 'grid', gridTemplateColumns: 'repeat(2,minmax(0,1fr))', gap: 14, marginTop: 15 }}>
          <div style={fieldWrap}>
            <label style={fieldLabel} htmlFor="murabbi-session-length"><span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}><Clock3 size={14}/> Default session length</span></label>
            <select id="murabbi-session-length" className="murabbi-settings-field" style={{ ...inputStyle, width: '100%', boxSizing: 'border-box' }} value={settings.sessionLength || '30'} onChange={(event) => update('sessionLength', event.target.value)}>
              {['15', '20', '30', '45', '60'].map((value) => <option key={value} value={value}>{value} minutes</option>)}
            </select>
          </div>
          <div style={fieldWrap}>
            <label style={fieldLabel} htmlFor="murabbi-mentee-capacity"><span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}><UsersRound size={14}/> Default mentee capacity per mentor</span></label>
            <input id="murabbi-mentee-capacity" className="murabbi-settings-field" type="number" min="1" max="100" step="1" style={{ ...inputStyle, width: '100%', boxSizing: 'border-box' }} value={settings.maxMentees || '8'} onChange={(event) => update('maxMentees', event.target.value)} required />
          </div>
          <div style={fieldWrap}>
            <label style={fieldLabel} htmlFor="murabbi-weekly-sessions">Sessions per student per mentor each week</label>
            <input id="murabbi-weekly-sessions" className="murabbi-settings-field" type="number" min="1" max="21" step="1" style={{ ...inputStyle, width: '100%', boxSizing: 'border-box' }} value={settings.maxSessionsPerWeek ?? 3} onChange={(event) => update('maxSessionsPerWeek', event.target.value)} required />
          </div>
          <div style={fieldWrap}>
            <label style={fieldLabel} htmlFor="murabbi-chat-retention">Delete AI chats after (days)</label>
            <input id="murabbi-chat-retention" className="murabbi-settings-field" type="number" min="7" max="730" step="1" style={{ ...inputStyle, width: '100%', boxSizing: 'border-box' }} value={settings.chatRetentionDays ?? 180} onChange={(event) => update('chatRetentionDays', event.target.value)} required />
          </div>
          <div style={fieldWrap}>
            <label style={fieldLabel} htmlFor="murabbi-inactivity-days">Risk alert after no goal or session activity (days)</label>
            <input id="murabbi-inactivity-days" className="murabbi-settings-field" type="number" min="3" max="90" step="1" style={{ ...inputStyle, width: '100%', boxSizing: 'border-box' }} value={settings.inactivityDays ?? 14} onChange={(event) => update('inactivityDays', event.target.value)} required />
          </div>
          <div style={fieldWrap}>
            <label style={fieldLabel} htmlFor="murabbi-login-days">Risk alert after no sign-in (days)</label>
            <input id="murabbi-login-days" className="murabbi-settings-field" type="number" min="3" max="90" step="1" style={{ ...inputStyle, width: '100%', boxSizing: 'border-box' }} value={settings.loginInactivityDays ?? 21} onChange={(event) => update('loginInactivityDays', event.target.value)} required />
          </div>
        </div>
        <div style={{ marginTop: 18 }}>
          <div style={fieldLabel}>Crisis helplines (shown in the AI Psychiatrist)</div>
          <div style={{ display: 'grid', gap: 8 }}>
            {(settings.helplines || []).map((line, index) => (
              <div key={index} className="murabbi-settings-grid" style={{ display: 'grid', gridTemplateColumns: 'minmax(0,1.3fr) minmax(0,.8fr) minmax(0,1.3fr) auto', gap: 8 }}>
                <input aria-label="Helpline name" className="murabbi-settings-field" style={{ ...inputStyle, width: '100%', boxSizing: 'border-box' }} value={line.name || ''} placeholder="Name" onChange={(event) => update('helplines', (settings.helplines || []).map((item, i) => (i === index ? { ...item, name: event.target.value } : item)))} />
                <input aria-label="Helpline phone" className="murabbi-settings-field" style={{ ...inputStyle, width: '100%', boxSizing: 'border-box' }} value={line.phone || ''} placeholder="Phone" onChange={(event) => update('helplines', (settings.helplines || []).map((item, i) => (i === index ? { ...item, phone: event.target.value } : item)))} />
                <input aria-label="Helpline note" className="murabbi-settings-field" style={{ ...inputStyle, width: '100%', boxSizing: 'border-box' }} value={line.note || ''} placeholder="Note" onChange={(event) => update('helplines', (settings.helplines || []).map((item, i) => (i === index ? { ...item, note: event.target.value } : item)))} />
                <button type="button" onClick={() => update('helplines', (settings.helplines || []).filter((_, i) => i !== index))} style={{ border: '1px solid #fecaca', background: '#fff7f7', color: '#b91c1c', borderRadius: 10, padding: '0 12px', cursor: 'pointer', fontWeight: 800 }}>Remove</button>
              </div>
            ))}
            <button type="button" onClick={() => update('helplines', [...(settings.helplines || []), { name: '', phone: '', note: '' }])} style={{ justifySelf: 'start', border: '1px solid #cfe4d8', background: '#f2faf5', color: '#0b6b5c', borderRadius: 10, padding: '8px 12px', cursor: 'pointer', fontWeight: 800 }}>Add helpline</button>
          </div>
        </div>
        <label style={{ display: 'flex', alignItems: 'flex-start', gap: 11, marginTop: 18, padding: 13, border: '1px solid #e1ebe5', borderRadius: 11, background: '#f7faf8', cursor: 'pointer' }}>
          <input type="checkbox" checked={!!settings.maintenance} onChange={(event) => update('maintenance', event.target.checked)} style={{ width: 17, height: 17, marginTop: 1, accentColor: '#0e7651' }}/>
          <span>
            <strong style={{ display: 'block', color: '#164b38', fontSize: 12 }}>Maintenance mode</strong>
            <span style={{ display: 'block', marginTop: 3, color: '#65796f', fontSize: 11, lineHeight: 1.5 }}>While maintenance mode is on, only administrators can sign in. Students, mentors and coordinators see a maintenance message.</span>
          </span>
        </label>
        <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: 18 }}>
          <button type="submit" className="murabbi-settings-save" style={{ ...btnPrimary, display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: 8, minWidth: 165 }}><ShieldCheck size={16}/> Save system settings</button>
        </div>
      </form>

      <section className="murabbi-settings-panel" style={{ border: '1px solid #dce9e1', borderRadius: 16, background: '#fff', overflow: 'hidden', boxShadow: '0 6px 18px rgba(10,52,38,.055)' }}>
        <header className="murabbi-settings-heading" style={{ border: 0, borderRadius: 0, padding: '16px 19px', display: 'flex', alignItems: 'center', gap: 11 }}>
          <span style={{ width: 40, height: 40, flex: '0 0 40px', display: 'grid', placeItems: 'center', color: '#f3c63f', border: '1px solid rgba(243,198,63,.45)', borderRadius: 12, background: 'rgba(243,198,63,.12)' }}><BellRing size={20}/></span>
          <div>
            <div style={{ color: '#f3c63f', fontSize: 10, fontWeight: 900, letterSpacing: '.14em' }}>ROLE-TARGETED COMMUNICATION</div>
            <h3 style={{ margin: '3px 0 0', color: '#fff', fontSize: 17, fontWeight: 900 }}>Send notifications</h3>
          </div>
        </header>
        <form onSubmit={onSendNotification} style={{ padding: 19, display: 'grid', gap: 13 }}>
          <p style={{ margin: 0, color: '#60756b', fontSize: 12, lineHeight: 1.6 }}>Send an in-app announcement to mentors, mentees, or both groups. These messages are delivered to the selected recipients only and are not added to the administrator's notification feed.</p>
          <div style={fieldWrap}>
            <label style={fieldLabel} htmlFor="murabbi-notification-title">Notification title</label>
            <input id="murabbi-notification-title" className="murabbi-notice-input" style={{ ...inputStyle, width: '100%', boxSizing: 'border-box' }} value={notificationDraft.title || ''} onChange={(event) => updateNotification('title', event.target.value)} placeholder="e.g. Updated mentorship schedule" maxLength={160} required />
          </div>
          <div style={fieldWrap}>
            <label style={fieldLabel} htmlFor="murabbi-notification-message">Message</label>
            <textarea id="murabbi-notification-message" className="murabbi-notice-input" style={{ ...inputStyle, width: '100%', boxSizing: 'border-box', resize: 'vertical' }} rows={4} value={notificationDraft.message || ''} onChange={(event) => updateNotification('message', event.target.value)} placeholder="Write the announcement for your selected audience..." maxLength={3000} required />
          </div>
          <div className="murabbi-notice-grid" style={{ display: 'grid', gridTemplateColumns: 'repeat(2,minmax(0,1fr))', gap: 12 }}>
            <div style={fieldWrap}>
              <label style={fieldLabel} htmlFor="murabbi-notification-audience"><span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}><Users size={14}/> Audience</span></label>
              <select id="murabbi-notification-audience" className="murabbi-notice-input" style={{ ...inputStyle, width: '100%', boxSizing: 'border-box' }} value={notificationDraft.audience || 'both'} onChange={(event) => updateNotification('audience', event.target.value)}>
                <option value="mentor">Mentors only</option>
                <option value="mentee">Mentees only</option>
                <option value="both">Both mentors & mentees</option>
              </select>
            </div>
            <div style={fieldWrap}>
              <label style={fieldLabel} htmlFor="murabbi-notification-channel"><span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}><Mail size={14}/> Delivery channel</span></label>
              <select id="murabbi-notification-channel" className="murabbi-notice-input" style={{ ...inputStyle, width: '100%', boxSizing: 'border-box' }} value={notificationDraft.channel || 'in-app'} onChange={(event) => updateNotification('channel', event.target.value)}>
                <option value="in-app">In-app notification</option>
                <option value="email">In-app + Email</option>
                <option value="push">In-app + Web Push</option>
                <option value="whatsapp">In-app + WhatsApp</option>
              </select>
            </div>
          </div>
          {notificationDraft.channel && notificationDraft.channel !== 'in-app' && <div style={{ padding: 11, border: '1px solid #f0dfb0', borderRadius: 10, background: '#fff9e9', color: '#805b17', fontSize: 11, lineHeight: 1.55 }}>The backend always stores an in-app notification. Additional email, push or WhatsApp delivery depends on the configured provider and recipient preferences; push and WhatsApp are currently disabled in the supplied delivery service.</div>}
          <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
            <button type="submit" className="murabbi-notice-send" style={{ ...btnPrimary, display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: 8, minWidth: 175 }}><Send size={16}/> Send to selected audience</button>
          </div>
        </form>
      </section>

      <div style={{ padding: 13, border: '1px solid #dce9e1', borderRadius: 11, background: '#f6faf7', color: '#63776d', fontSize: 11, lineHeight: 1.6 }}>
        <strong style={{ color: '#36554b' }}>Current risk rules:</strong> At-Risk is currently triggered by goal completion below 50% or a recent wellbeing signal; Moderate is below 75%. These are displayed for administrator transparency and remain governed by the existing risk calculation.
      </div>

      <div style={{ padding: 13, border: '1px solid #dce9e1', borderRadius: 11, background: '#f6faf7', color: '#63776d', fontSize: 11, lineHeight: 1.6 }}>
        <strong style={{ color: '#36554b' }}>Settings persistence:</strong> Existing institution preferences continue to use the current save handler. Notification delivery uses the authenticated MongoDB-backed Notifications API.
      </div>
    </div>
  );
}
