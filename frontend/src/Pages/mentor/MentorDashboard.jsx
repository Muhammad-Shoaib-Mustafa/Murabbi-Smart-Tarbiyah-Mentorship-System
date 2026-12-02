import React, { useEffect, useMemo, useState } from 'react';

import {

  AlertTriangle, Calendar, Users, CheckCircle, User,

  Search as SearchIconDefault, MessageSquare, Send, RefreshCw,

  ArrowUpRight, X, GraduationCap, Clock, Target,

} from 'lucide-react';

import { apiRequest } from '../../services/api';



/**

 * Mentor portal dashboard.

 *

 * Data ownership:

 * - Assigned mentees are loaded from the authenticated MongoDB API.

 * - Goals are supplied by App.jsx (which loads /goals/mentees).

 * - Sessions are supplied by App.jsx (which loads /sessions/my).

 * - Mutations are delegated to App.jsx handlers so the existing auth token,

 *   API error handling, session refresh and notification flow remain centralised.

 *

 * No demo/localStorage data is presented as live backend data here.

 */

const mentorDashboardUpgradeCss = `.mm-metric-button{appearance:none;text-align:left;color:#0d3b29;cursor:pointer;position:relative;overflow:hidden;animation:mm-rise-in .48s both;transition:transform .2s ease,border-color .2s ease,box-shadow .2s ease;background:linear-gradient(155deg,#fff,#f7fbf8)!important;border:1px solid #d7e5dc!important}

.mm-metric-button:hover{transform:translateY(-4px);border-color:rgba(243,198,63,.8)!important;box-shadow:0 14px 26px rgba(13,59,41,.12)!important}.mm-metric-button:active{transform:translateY(-1px) scale(.99)}.mm-metric-button:focus-visible,.mm-student-card-button:focus-visible{outline:3px solid rgba(243,198,63,.75);outline-offset:3px}

.mm-metric-top{display:flex;justify-content:space-between;align-items:center;margin-bottom:10px}.mm-metric-icon{width:34px;height:34px;display:grid;place-items:center;border-radius:11px;background:#0d3b29;color:#f3c63f}.mm-metric-arrow{color:#a0b7aa;transition:transform .2s ease}.mm-metric-button:hover .mm-metric-arrow{transform:translate(2px,-2px);color:#0d3b29}.mm-metric-button small{display:block;color:#385b4b!important;font-size:12px;letter-spacing:.01em}.mm-metric-button strong{color:#0d3b29!important;font-size:29px!important}.mm-metric-description{display:block;color:#5b7566;font-size:11px;line-height:1.45;margin-top:6px}

.mm-section-heading{background:#0d3b29;border:1px solid rgba(243,198,63,.42);border-radius:15px;padding:15px 17px;margin:0 0 16px;box-shadow:0 8px 20px rgba(13,59,41,.12)}.mm-section-heading .mm-section-eyebrow{display:block;color:#f3c63f;text-transform:uppercase;letter-spacing:.12em;font-size:10px;font-weight:900;margin-bottom:5px}.mm-section-heading h3{display:flex;align-items:center;gap:8px;color:#fff!important;font-size:17px;margin:0 0 5px!important}.mm-section-heading h3 svg{color:#f3c63f}.mm-section-heading p{color:#e2ece6!important;font-size:12px;line-height:1.5;margin:0!important}

.mm-alert-enhanced{animation:mm-rise-in .45s both;transition:transform .2s ease,border-color .2s ease,box-shadow .2s ease;border-left:3px solid #f3c63f!important}.mm-alert-enhanced:hover{transform:translateY(-2px);border-color:#e6c66c!important;box-shadow:0 12px 25px rgba(13,59,41,.1)!important}.mm-alert-content{display:flex;flex-direction:column;gap:4px}.mm-alert-content b{color:#153c2c}.mm-alert-badge{align-self:flex-start;background:#fff4d3;color:#795d12;border:1px solid #f1d57b;border-radius:99px;padding:3px 8px;font-size:10px;font-weight:900;letter-spacing:.02em}.mm-alert-enhanced button{background:#0d3b29!important;color:#fff!important;border:1px solid rgba(243,198,63,.6)!important;transition:all .2s ease}.mm-alert-enhanced button:hover{background:#125438!important;transform:translateY(-1px);box-shadow:0 0 0 3px rgba(243,198,63,.12)}

.mm-manage-sessions{display:inline-flex!important;align-items:center;gap:8px;justify-content:center;background:#0d3b29!important;color:#fff!important;border:1px solid #f3c63f!important;border-radius:10px!important;padding:11px 15px!important;font-weight:900!important;transition:all .2s ease!important}.mm-manage-sessions:hover{transform:translateY(-2px);box-shadow:0 0 0 3px rgba(243,198,63,.14),0 8px 18px rgba(13,59,41,.15)}

.mm-student-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(230px,1fr));gap:13px}.mm-student-card-button{appearance:none;text-align:left;display:flex;flex-direction:column;gap:8px;min-width:0;border:1px solid #d7e5dc!important;background:linear-gradient(155deg,#fff,#f7fbf8)!important;color:#0d3b29;cursor:pointer;border-radius:15px;padding:15px;animation:mm-rise-in .45s both;transition:transform .2s ease,border-color .2s ease,box-shadow .2s ease}.mm-student-card-button:hover{transform:translateY(-3px);border-color:rgba(243,198,63,.85)!important;box-shadow:0 12px 24px rgba(13,59,41,.1)}.mm-student-card-head{display:flex;align-items:center;justify-content:space-between;gap:8px}.mm-student-avatar{display:grid;place-items:center;width:31px;height:31px;border-radius:10px;background:#0d3b29;color:#f3c63f}.mm-student-open{display:inline-flex;align-items:center;gap:4px;color:#587466;font-size:10px;font-weight:800}.mm-student-card-button b{color:#163d2c;font-size:14px;overflow-wrap:anywhere}.mm-student-email{font-size:11px;color:#6a8174;overflow-wrap:anywhere}.mm-student-department{align-self:flex-start;display:inline-flex;align-items:center;gap:5px;background:#eaf3ed;border:1px solid #d7e5dc;border-radius:99px;padding:4px 8px;color:#315d47;font-size:10px;font-weight:800}.mm-progress-track{height:7px;border-radius:99px;background:#e6eee9;overflow:hidden}.mm-progress-track>div{height:100%;border-radius:inherit;background:linear-gradient(90deg,#0d3b29,#f3c63f);transition:width .4s ease}.mm-student-progress-label{display:flex;justify-content:space-between;align-items:center;color:#60786b;font-size:11px}.mm-student-progress-label strong{color:#0d3b29;font-size:12px}

.mm-message-grid{display:grid;grid-template-columns:repeat(1,minmax(0,1fr));gap:14px;margin-top:14px;max-height:720px;overflow-y:auto;padding:2px 3px 5px}@media(min-width:768px){.mm-message-grid{grid-template-columns:repeat(2,minmax(0,1fr))}}.mm-message-card{border:1px solid #d7e5dc;border-radius:14px;padding:15px;background:linear-gradient(155deg,#fff,#f7fbf8);min-width:0;transition:border-color .2s ease,box-shadow .2s ease}.mm-message-card:hover{border-color:#d8bd68;box-shadow:0 8px 18px rgba(13,59,41,.07)}.mm-message-card b{color:#153c2c}.mm-message-card textarea:focus{outline:2px solid rgba(13,59,41,.18);border-color:#0d3b29!important}.mm-send-update-button{background:#0d3b29!important;color:#fff!important;border:1px solid rgba(243,198,63,.65)!important;transition:all .2s ease}.mm-send-update-button:hover:not(:disabled){transform:translateY(-1px);background:#15543a!important;box-shadow:0 0 0 3px rgba(243,198,63,.1)}.mm-send-update-button:disabled{cursor:not-allowed}

.mm-modal-backdrop{position:fixed;inset:0;z-index:10050;background:rgba(2,19,14,.66);backdrop-filter:blur(4px);display:flex;align-items:center;justify-content:center;padding:24px 16px;overflow-y:auto;animation:mm-fade-in .18s ease both}.mm-modal{width:min(700px,100%);max-height:calc(100vh - 3rem);margin:auto;display:flex;flex-direction:column;overflow:hidden;overscroll-behavior:contain;background:#f8fbf9;color:#123b2b;border:1px solid rgba(243,198,63,.45);border-radius:18px;padding:0;box-shadow:0 24px 64px rgba(0,0,0,.32);animation:mm-modal-in .22s ease both}.mm-modal-header{display:flex;align-items:flex-start;justify-content:space-between;gap:12px;background:#0d3b29;border-radius:12px;padding:18px 20px;margin:14px 14px 12px;flex-shrink:0}.mm-modal .mm-modal-header .mm-section-eyebrow{color:#f3c63f!important;text-transform:uppercase;letter-spacing:.12em;font-size:10px;font-weight:900}.mm-modal .mm-modal-header h2{margin:5px 0;color:#ffffff!important;font-size:20px;line-height:1.25;font-weight:800}.mm-modal .mm-modal-header p{margin:4px 0 0;color:#e2ece6!important;font-size:12px;line-height:1.5;overflow-wrap:anywhere}.mm-modal .mm-modal-row,.mm-modal .mm-goal-breakdown,.mm-modal .mm-detail-record,.mm-modal .mm-student-summary-grid>div{color:#163d2c!important}.mm-modal .mm-modal-row b,.mm-modal .mm-record-title-row b{color:#163d2c!important}.mm-modal .mm-modal-row small,.mm-modal .mm-modal-row p,.mm-modal .mm-detail-record p,.mm-modal .mm-record-meta,.mm-modal .mm-student-summary-grid small,.mm-modal .mm-goal-mini{color:#526b5e!important}.mm-modal .mm-empty-state{color:#405f50!important}.mm-modal .mm-detail-section h3{color:#0d3b29!important}.mm-modal .mm-status-chip{color:#315b45!important}.mm-modal .mm-status-warning{color:#765e14!important}.mm-modal .mm-status-success{color:#12623d!important}.mm-modal .mm-student-summary-grid strong{color:#0d3b29!important}.mm-modal .mm-goal-tasks,.mm-modal .mm-goal-tasks>div{color:#315b45!important}

.mm-modal-close{display:grid;place-items:center;width:34px;height:34px;border-radius:10px;border:1px solid rgba(243,198,63,.4);background:rgba(243,198,63,.12);color:#f3c63f;cursor:pointer;transition:all .2s ease}.mm-modal-close:hover{background:#f3c63f;color:#0d3b29;transform:scale(1.04)}.mm-modal-body{flex:1;min-height:0;overflow-y:auto;padding:0 14px 14px;overscroll-behavior:contain}.mm-modal-list{display:grid;gap:10px}.mm-modal-row{display:flex;align-items:center;justify-content:space-between;gap:12px;border:1px solid #d8e5dc;border-radius:12px;background:#fff;padding:13px;color:#163d2c}.mm-modal-row b{font-size:13px}.mm-modal-row small{display:block;color:#60786b;font-size:11px;margin-top:4px;line-height:1.5;overflow-wrap:anywhere}.mm-modal-row p{color:#546d60;font-size:12px;margin:7px 0 0;line-height:1.5}.mm-modal-student-row{width:100%;text-align:left;cursor:pointer;transition:all .2s ease}.mm-modal-student-row:hover{border-color:#d6b654;transform:translateY(-1px)}.mm-modal-student-row>div{flex:1;min-width:0}.mm-goal-breakdown{border:1px solid #d8e5dc;border-radius:12px;padding:12px;background:#fff}.mm-goal-mini{display:flex;justify-content:space-between;gap:10px;border-top:1px solid #edf2ef;padding:8px 0;font-size:11px;color:#496558}.mm-empty-state{padding:22px;text-align:center;background:#fff;border:1px dashed #c9d9cf;border-radius:12px;color:#60786b;font-size:13px}.mm-status-chip{display:inline-flex;align-items:center;border:1px solid #d8e5dc;background:#eef5f0;color:#315b45;border-radius:99px;padding:4px 8px;font-size:10px;font-weight:800;white-space:nowrap}.mm-status-warning{background:#fff4d4;border-color:#ecd37d;color:#765e14}.mm-status-success{background:#e5f5eb;border-color:#c2e3d0;color:#12623d}.mm-student-summary-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(130px,1fr));gap:10px;margin-bottom:18px}.mm-student-summary-grid>div{background:#fff;border:1px solid #d8e5dc;border-radius:12px;padding:12px;min-width:0}.mm-student-summary-grid small{display:block;color:#60786b;font-size:10px;font-weight:800}.mm-student-summary-grid strong{display:block;color:#0d3b29;font-size:17px;margin-top:5px;overflow-wrap:anywhere}.mm-detail-section{margin-top:17px}.mm-detail-section h3{display:flex;align-items:center;gap:8px;color:#0d3b29;font-size:15px;margin:0 0 10px}.mm-detail-section h3 svg{color:#0d3b29}.mm-detail-list{display:grid;gap:10px}.mm-detail-record{background:#fff;border:1px solid #d8e5dc;border-radius:12px;padding:13px}.mm-record-title-row{display:flex;align-items:flex-start;justify-content:space-between;gap:10px}.mm-record-title-row b{color:#163d2c;font-size:13px}.mm-detail-record p{margin:8px 0;color:#536b5e;font-size:12px;line-height:1.55;overflow-wrap:anywhere}.mm-record-meta{display:flex;align-items:center;gap:8px;flex-wrap:wrap;color:#63796d;font-size:11px;margin-top:8px}.mm-record-meta span{display:inline-flex;align-items:center;gap:4px}.mm-record-note{padding:8px 10px;background:#eef5f0;border-radius:8px}

@keyframes mm-rise-in{from{opacity:0;transform:translateY(12px)}to{opacity:1;transform:translateY(0)}}@keyframes mm-fade-in{from{opacity:0}to{opacity:1}}@keyframes mm-modal-in{from{opacity:0;transform:translateY(14px) scale(.985)}to{opacity:1;transform:translateY(0) scale(1)}}

@media(min-width:640px){.mm-modal-backdrop{align-items:center;padding:24px}.mm-modal{margin:2.5rem auto;max-height:calc(100vh - 3rem)}}@media(max-width:640px){.mm-modal-backdrop{padding:16px;align-items:flex-start}.mm-modal{width:100%;max-height:calc(100vh - 3rem);margin:1.5rem auto 2rem;padding:0;border-radius:15px}.mm-modal-header{padding:14px 13px;gap:9px;margin:10px 10px 9px}.mm-modal-body{padding:0 10px 10px}.mm-modal .mm-modal-header h2{font-size:18px}.mm-modal-row{align-items:flex-start}.mm-student-summary-grid{gap:8px;margin-bottom:12px}.mm-student-summary-grid>div{padding:10px}.mm-detail-section{margin-top:13px}.mm-detail-record{padding:11px}.mm-metrics{grid-template-columns:repeat(2,minmax(0,1fr))}.mm-metric{padding:13px}.mm-metric-button strong{font-size:23px!important}.mm-student-grid{grid-template-columns:1fr}}

.mm-goal-tasks{margin-top:10px;padding:10px;background:#f3f8f5;border-radius:9px;color:#315b45;font-size:11px}.mm-goal-tasks>div{display:flex;justify-content:space-between;gap:8px;padding:6px 0;border-top:1px solid #dce9e1;color:#546d60}.mm-goal-tasks>div span:first-child{overflow-wrap:anywhere}

@media(prefers-reduced-motion:reduce){.mm-metric-button,.mm-alert-enhanced,.mm-student-card-button,.mm-modal-backdrop,.mm-modal{animation:none!important;transition:none!important}.mm-metric-button:hover,.mm-student-card-button:hover,.mm-alert-enhanced:hover{transform:none}}



.mm-mentees-page .mm-mentee-metrics{grid-template-columns:repeat(3,minmax(0,1fr))!important;align-items:stretch;gap:16px!important}
.mm-mentees-page .mm-mentee-metric-card{position:relative;display:flex;align-items:center;gap:13px;min-width:0;min-height:132px;text-align:left;border:1px solid #d8e5dc;border-radius:16px;background:linear-gradient(145deg,#fff,#f4faf6);padding:18px;color:#0d3b29;box-shadow:0 8px 22px rgba(13,59,41,.06);animation:mm-rise-in .45s both;transition:transform .22s ease,box-shadow .22s ease,border-color .22s ease;overflow:hidden}
.mm-mentees-page button.mm-mentee-metric-card{cursor:pointer}.mm-mentees-page .mm-mentee-metric-card:hover{transform:translateY(-4px);border-color:#f3c63f;box-shadow:0 14px 28px rgba(13,59,41,.13)}.mm-mentees-page .mm-mentee-metric-card:focus-visible{outline:3px solid rgba(243,198,63,.8);outline-offset:3px}.mm-mentees-page .mm-mentee-metric-card:nth-child(2){animation-delay:80ms}.mm-mentees-page .mm-mentee-metric-card:nth-child(3){animation-delay:160ms}
.mm-mentee-metric-icon{width:42px;height:42px;flex:0 0 42px;display:grid;place-items:center;border-radius:13px;background:#0d3b29;color:#f3c63f}.mm-mentee-metric-label{font-size:12px;font-weight:800;color:#4c6a5a;letter-spacing:.02em}.mm-mentees-page .mm-mentee-metric-card strong{display:block;margin-top:5px;color:#0d3b29;font-size:clamp(18px,1.6vw,22px);line-height:1.25;overflow-wrap:anywhere}.mm-mentees-page .mm-mentee-metric-card small{display:block;color:#678173;font-size:11px;line-height:1.45;margin-top:6px;overflow-wrap:anywhere}.mm-progress-ring{width:84px;height:84px;flex:0 0 84px;position:relative}.mm-progress-ring svg{width:100%;height:100%;display:block;transform:rotate(-90deg)}.mm-progress-ring circle{fill:none;stroke-width:7}.mm-progress-ring .mm-ring-bg{fill:none;stroke:#dfeae4}.mm-progress-ring .mm-ring-fill{fill:none;stroke:#f3c63f;stroke-linecap:round;transition:stroke-dashoffset 1s ease}.mm-progress-ring span{position:absolute;inset:0;display:grid;place-items:center;color:#0d3b29;font-size:17px;font-weight:900;line-height:1}
.mm-mentees-page .mm-section-heading{background:#0d3b29;border-radius:15px;padding:17px 20px;margin-bottom:14px;border:1px solid rgba(243,198,63,.25);box-shadow:0 8px 20px rgba(13,59,41,.1)}.mm-mentees-page .mm-section-heading .mm-section-eyebrow{color:#f3c63f!important;font-weight:900;letter-spacing:.12em}.mm-mentees-page .mm-section-heading h3{color:#fff!important;margin:7px 0;font-weight:800;display:flex;align-items:center;gap:8px;flex-wrap:wrap}.mm-mentees-page .mm-section-heading p{color:#e2ece6!important;margin:0;line-height:1.5}.mm-mentees-page .mm-mentee-workload-row{animation:mm-rise-in .4s both;transition:background .18s ease,transform .18s ease}.mm-mentees-page .mm-mentee-workload-row:hover{background:#f1f8f4;transform:translateY(-1px)}.mm-mentees-page .mm-mentee-workload-row[tabindex]{cursor:pointer}.mm-mentees-page .mm-workload-live{display:inline-flex;align-items:center;gap:6px;color:#1a6842;font-size:11px;font-weight:800}.mm-mentees-page .mm-workload-live i{display:block;width:7px;height:7px;border-radius:50%;background:#22c55e;box-shadow:0 0 0 3px rgba(34,197,94,.14);animation:mm-live-pulse 1.8s infinite}.mm-mentees-page .mm-workload-table-wrap{border:1px solid #d8e5dc;border-radius:13px;overflow:hidden;background:#fff}.mm-mentees-page .mm-workload-table-wrap th{background:#eef5f0;color:#365c48!important;white-space:nowrap}.mm-mentees-page .mm-workload-table-wrap td{color:#163d2c!important;vertical-align:middle}.mm-mentees-page .mm-workload-table-wrap table{border-collapse:separate;border-spacing:0}.mm-mentees-page .mm-workload-live{margin-bottom:10px!important}
@keyframes mm-live-pulse{0%,100%{opacity:1;box-shadow:0 0 0 3px rgba(34,197,94,.12)}50%{opacity:.55;box-shadow:0 0 0 5px rgba(34,197,94,.05)}}
@media(max-width:900px){.mm-mentees-page .mm-mentee-metrics{grid-template-columns:repeat(2,minmax(0,1fr))!important}.mm-mentees-page .mm-mentee-metric-card:nth-child(3){grid-column:1/-1}}
@media(max-width:600px){.mm-mentees-page .mm-mentee-metrics{grid-template-columns:1fr!important;gap:12px!important}.mm-mentees-page .mm-mentee-metric-card{padding:15px;min-height:112px}.mm-mentees-page .mm-mentee-metric-card:nth-child(3){grid-column:auto}.mm-mentees-page .mm-progress-ring{width:80px;height:80px;flex-basis:80px}}
@media(prefers-reduced-motion:reduce){.mm-mentees-page .mm-mentee-metric-card,.mm-mentees-page .mm-mentee-workload-row,.mm-mentees-page .mm-workload-live i{animation:none!important;transition:none!important}.mm-mentees-page .mm-mentee-metric-card:hover,.mm-mentees-page .mm-mentee-workload-row:hover{transform:none!important}}


.mm-goal-filter-grid input,.mm-goal-filter-grid select{width:100%;min-width:0;box-sizing:border-box;border-radius:10px!important;border:1px solid #d6e3db!important;background:#fff!important;color:#153c2b!important;padding:11px 12px!important;font-size:13px!important;transition:border-color .18s ease,box-shadow .18s ease}.mm-goal-filter-grid input:focus,.mm-goal-filter-grid select:focus{outline:none;border-color:#0d3b29!important;box-shadow:0 0 0 3px rgba(13,59,41,.12)}.mm-goal-review-card{animation:mm-rise-in .35s both;transition:transform .2s ease,border-color .2s ease,box-shadow .2s ease;min-width:0}.mm-goal-review-card:hover{transform:translateY(-2px);border-color:rgba(243,198,63,.75)!important;box-shadow:0 9px 20px rgba(13,59,41,.08)}.mm-goal-review-card button{border-radius:9px!important;font-weight:800!important;transition:all .18s ease!important}.mm-goal-review-card button:hover{transform:translateY(-1px)}@media(max-width:760px){.mm-goal-filter-grid{grid-template-columns:1fr!important}}@media(max-height:650px){.mm-modal-backdrop{align-items:flex-start;padding-top:18px;padding-bottom:18px}.mm-modal{max-height:calc(100vh - 36px)}}
`;



export default function MentorDashboard(props) {

  const {

    role, tab, displayName = 'Mentor', myMentees = [], avgScore = 0,

    mentorSessions = [], mentorAlerts = [], setActiveTab = () => {},

    sessionRow, todayKey = () => new Date().toISOString().slice(0, 10),

    menteeStats = [], metricCardStyle, metricLabelStyle, metricValueStyle,

    btnPrimary = {}, riskOf, cardStyle = {}, cardTitleStyle = {},

    u = {}, thStyle = {}, tdStyle = {}, badge = () => ({}),

    lastSessionOf = () => '—', goals = [], reviewGoal,

    RISK_COLORS = {

      'At-Risk': ['#ef4444', 'rgba(239,68,68,.15)'],

      Moderate: ['#d97706', 'rgba(245,158,11,.15)'],

      Low: ['#10b981', 'rgba(16,185,129,.15)'],

      New: ['#64748b', 'rgba(100,116,139,.15)'],

    },

    onSendStudentMessage, ui = {},

  } = props;



  const [serverMentees, setServerMentees] = useState([]);

  const [menteesLoading, setMenteesLoading] = useState(false);

  const [menteesError, setMenteesError] = useState('');

  const [metricDetail, setMetricDetail] = useState('');

  const [selectedStudent, setSelectedStudent] = useState(null);



  const loadAssignedMentees = async () => {

    setMenteesLoading(true);

    setMenteesError('');

    try {

      const result = await apiRequest('/mentor/mentees');

      if (!Array.isArray(result.mentees)) {

        throw new Error('The mentor mentees API returned an unexpected response.');

      }

      setServerMentees(result.mentees);

    } catch (error) {

      setMenteesError(error.message || 'Could not load assigned mentees from the server.');

    } finally {

      setMenteesLoading(false);

    }

  };



  useEffect(() => {

    if (role !== 'mentor') return undefined;

    let cancelled = false;

    const load = async () => {

      setMenteesLoading(true);

      setMenteesError('');

      try {

        const result = await apiRequest('/mentor/mentees');

        if (!Array.isArray(result.mentees)) {

          throw new Error('The mentor mentees API returned an unexpected response.');

        }

        if (!cancelled) setServerMentees(result.mentees);

      } catch (error) {

        if (!cancelled) setMenteesError(error.message || 'Could not load assigned mentees from the server.');

      } finally {

        if (!cancelled) setMenteesLoading(false);

      }

    };

    load();

    return () => { cancelled = true; };

  }, [role]);



  const gStatus = ui.gStatus || ((goal) => {

    if (goal.status) return String(goal.status).toLowerCase();

    if (goal.done === true) return 'done';

    if (goal.due && goal.due < todayKey()) return 'missed';

    return 'pending';

  });

  const safeEmail = (value) => String(value || '').trim().toLowerCase();



  // Server-returned mentees are the source of truth. App.jsx's local users list

  // is deliberately not used as a fallback if the API is unavailable.

  const dashboardMentees = serverMentees;

  const dashboardStats = useMemo(() => dashboardMentees.map((student) => {

    const email = safeEmail(student.email);

    const studentGoals = goals.filter((goal) => safeEmail(goal.ownerEmail) === email);

    const done = studentGoals.filter((goal) => gStatus(goal) === 'done').length;

    const missed = studentGoals.filter((goal) => gStatus(goal) === 'missed').length;

    const total = studentGoals.length;

    const attended = mentorSessions.filter((session) => safeEmail(session.menteeEmail) === email && session.status === 'completed').length;

    const score = total ? Math.round((done / total) * 100) : 0;

    const fromParent = menteeStats.find((item) => safeEmail(item.email) === email);

    return {

      ...student,

      id: String(student.id || student._id || email),

      st: {

        ...(fromParent?.st || {}),

        total, done, missed, pending: Math.max(0, total - done - missed),

        attended, score,

      },

    };

  }), [dashboardMentees, goals, mentorSessions, menteeStats, gStatus]);



  const computedAvgScore = dashboardStats.length

    ? Math.round(dashboardStats.reduce((sum, item) => sum + item.st.score, 0) / dashboardStats.length)

    : 0;

  const getRisk = riskOf || ((stats) => (

    stats.total === 0 ? 'New' : stats.score < 50 ? 'At-Risk' : stats.score < 75 ? 'Moderate' : 'Low'

  ));



  const computedAlerts = useMemo(() => dashboardStats.map((student) => {

    const reasons = [];

    if (student.st.total > 0 && student.st.score < 50) reasons.push('Goal completion is below 50%');

    if (student.st.missed >= 2) reasons.push(`${student.st.missed} missed goals`);

    if (student.st.total > 0 && student.st.attended === 0) reasons.push('No completed mentoring session yet');

    const completed = mentorSessions

      .filter((session) => safeEmail(session.menteeEmail) === safeEmail(student.email) && session.status === 'completed')

      .sort((a, b) => `${b.date || ''}${b.time || ''}`.localeCompare(`${a.date || ''}${a.time || ''}`))[0];

    if (completed?.date) {

      const ageDays = (new Date(`${todayKey()}T00:00:00`) - new Date(`${completed.date}T00:00:00`)) / 86400000;

      if (Number.isFinite(ageDays) && ageDays > 30) reasons.push('No completed session in the last 30 days');

    }

    return { ...student, reasons };

  }).filter((student) => student.reasons.length > 0), [dashboardStats, mentorSessions, todayKey]);



  const upcomingSessions = mentorSessions

    .filter((session) => session.date >= todayKey() && ['pending', 'confirmed'].includes(session.status))

    .sort((a, b) => `${a.date || ''}${a.time || ''}`.localeCompare(`${b.date || ''}${b.time || ''}`))

    .slice(0, 5);



  const studentGoalsOf = (student) => goals.filter((goal) => safeEmail(goal.ownerEmail) === safeEmail(student?.email));

  const studentSessionsOf = (student) => mentorSessions.filter((session) => safeEmail(session.menteeEmail) === safeEmail(student?.email)).sort((a, b) => `${a.date || ''}${a.time || ''}`.localeCompare(`${b.date || ''}${b.time || ''}`));

  const closeStudentModal = () => setSelectedStudent(null);

  useEffect(() => {

    if (!selectedStudent && !metricDetail) return undefined;

    const onKeyDown = (event) => { if (event.key === 'Escape') { closeStudentModal(); setMetricDetail(''); } };

    window.addEventListener('keydown', onKeyDown);

    return () => window.removeEventListener('keydown', onKeyDown);

  }, [selectedStudent, metricDetail]);



  if (role !== 'mentor') return null;



  return <>

    <style>{mentorDashboardUpgradeCss}</style>

    {tab === 'dashboard' && <div className="mm-page" style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>

      <div className="mm-hero">

        <div>

          <span className="mm-eyebrow">Mentorship workspace</span>

          <h2>Assalamu Alaikum, <em>{String(displayName || u.fullName || 'Mentor').trim().split(/\s+/).filter((w) => !/^(dr|prof|ust|mr|mrs|ms|engr|sir)\.?$/i.test(w))[0] || 'Mentor'}.</em></h2>

          <p>Guide your assigned students, follow their goals and manage sessions in one place.</p>

        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 9, flexWrap: 'wrap' }}>

          <button type="button" onClick={() => setActiveTab('schedule')}>Open my schedule →</button>

        </div>

      </div>



      {menteesError && <div className="mm-alert" role="alert">

        <div><b>Could not load your assigned mentees</b><p>{menteesError}</p><p className="mm-muted">Check that the backend mentor route is mounted and that you are signed in.</p></div>

        <button type="button" onClick={loadAssignedMentees} disabled={menteesLoading}><RefreshCw size={14}/> Retry</button>

      </div>}



      <div className="mm-metrics">

        {[

          ['Assigned students', menteesLoading ? '…' : dashboardMentees.length, 'assigned', Users, 'Students currently under your mentorship'],

          ['Average goal completion', menteesLoading ? '…' : `${computedAvgScore}%`, 'goals', Target, 'Goal completion across your assigned students'],

          ['Pending requests', mentorSessions.filter((session) => session.status === 'pending').length, 'requests', Calendar, 'Pending counseling and mentoring requests'],

          ['Students needing follow-up', menteesLoading ? '…' : computedAlerts.length, 'followup', AlertTriangle, 'Students with activity or goal follow-up alerts'],

        ].map(([label, value, key, Icon, description], index) => <button type="button" className="mm-metric mm-metric-button" key={label} onClick={() => setMetricDetail(key)} style={{ animationDelay: `${index * 85}ms` }} aria-label={`View details for ${label}`}>

          <div className="mm-metric-top"><span className="mm-metric-icon"><Icon size={18}/></span><ArrowUpRight size={16} className="mm-metric-arrow"/></div>

          <small>{label}</small><strong>{value}</strong><span className="mm-metric-description">{description}</span>

        </button>)}

      </div>



      <div className="mm-grid">

        <section className="mm-section">

          <div className="mm-section-heading"><span className="mm-section-eyebrow">Student care</span><h3><AlertTriangle size={18}/> Follow-up alerts</h3><p>Activity-based reminders from goals and sessions, not clinical or emotional-risk diagnoses.</p></div>

          {menteesLoading && <p className="mm-muted">Loading assigned students…</p>}

          {!menteesLoading && !menteesError && computedAlerts.length === 0 && <p className="mm-muted">No current follow-up flags.</p>}

          {computedAlerts.map((student, index) => <div className="mm-alert mm-alert-enhanced" key={student.email} style={{ animationDelay: `${index * 70}ms` }}>

            <div className="mm-alert-content"><span className="mm-alert-badge">Needs follow-up</span><b>{student.fullName || student.email}</b><p>{student.reasons.join(' · ')}</p></div>

            <button type="button" onClick={() => setSelectedStudent(student)}>View details</button>

          </div>)}

        </section>



        <section className="mm-section">

          <div className="mm-section-heading"><span className="mm-section-eyebrow">Mentorship calendar</span><h3><Calendar size={18}/> Upcoming & pending sessions</h3><p>Keep scheduled meetings and incoming requests moving forward.</p></div>

          {upcomingSessions.length === 0 && <p className="mm-muted">No upcoming or pending sessions.</p>}

          {upcomingSessions.map((session) => <React.Fragment key={session.id || session._id}>{sessionRow?.(session, true)}</React.Fragment>)}

          <button type="button" className="mm-manage-sessions" style={{ ...btnPrimary, marginTop: 14 }} onClick={() => setActiveTab('schedule')}>Manage all sessions <ArrowUpRight size={16}/></button>

        </section>

      </div>



      <section className="mm-section">

        <div className="mm-section-heading"><span className="mm-section-eyebrow">Student progress</span><h3>Assigned students at a glance</h3><p>Open any student to explore their goals and mentoring sessions.</p></div>

        {menteesLoading && <p className="mm-muted">Loading mentee progress from the server…</p>}

        {!menteesLoading && !menteesError && dashboardStats.length === 0 && <p className="mm-muted">No students are currently assigned to your account.</p>}

        <div className="mm-student-grid">

          {dashboardStats.map((student, index) => <button type="button" className="mm-student-card mm-student-card-button" key={student.email} onClick={() => setSelectedStudent(student)} style={{ animationDelay: `${index * 65}ms` }}>

            <div className="mm-student-card-head"><span className="mm-student-avatar"><User size={18}/></span><span className="mm-student-open"><ArrowUpRight size={15}/> View goals & sessions</span></div>

            <b>{student.fullName || 'Mentee'}</b>

            <span className="mm-student-email">{student.email || 'Email not available'}</span>

            <span className="mm-student-department"><GraduationCap size={13}/>{student.department || student.program || 'Student'}</span>

            <div className="mm-progress-track"><div style={{ width: `${student.st.score}%` }}/></div>

            <div className="mm-student-progress-label"><span>{student.st.done}/{student.st.total} goals completed</span><strong>{student.st.score}%</strong></div>

          </button>)}

        </div>

      </section>



      {!menteesLoading && dashboardMentees.length > 0 && <MentorMessagePanel students={dashboardMentees} onSend={onSendStudentMessage}/>}


    </div>}



    {tab === 'mentees' && <div className="mm-page mm-mentees-page" style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>

      {menteesError && <div className="mm-alert" role="alert"><div><b>Assigned mentees are unavailable</b><p>{menteesError}</p></div><button type="button" onClick={loadAssignedMentees} disabled={menteesLoading}>Retry</button></div>}

      <div className="mm-mentee-metrics" style={{ display: 'grid', gridTemplateColumns: 'repeat(3, minmax(0, 1fr))', gap: 16 }}>
        <button type="button" className="mm-mentee-metric-card" onClick={() => setMetricDetail('assigned')} aria-label="View all assigned mentees">
          <span className="mm-mentee-metric-icon"><Users size={22}/></span><span style={{minWidth:0,flex:1}}><span className="mm-mentee-metric-label">Total Mentees</span><strong>{menteesLoading ? '…' : `${dashboardMentees.length} Students`}</strong><small>View complete student directory</small></span><ArrowUpRight size={17} color="#789384"/>
        </button>
        <button type="button" className="mm-mentee-metric-card" onClick={() => setMetricDetail('followup')} aria-label="View mentees requiring at-risk action">
          <span className="mm-mentee-metric-icon"><AlertTriangle size={22}/></span><span style={{minWidth:0,flex:1}}><span className="mm-mentee-metric-label">At-Risk Alerts</span><strong>{menteesLoading ? '…' : `${dashboardStats.filter((student) => getRisk(student.st) === 'At-Risk').length} Need Action`}</strong><small>Review students needing follow-up</small></span><ArrowUpRight size={17} color="#789384"/>
        </button>
        <div className="mm-mentee-metric-card" aria-label={`Average progress ${computedAvgScore}%`}>
          <span className="mm-progress-ring"><svg viewBox="0 0 88 88" role="img" aria-label="Average goal progress"><circle className="mm-ring-bg" cx="44" cy="44" r="34"/><circle className="mm-ring-fill" cx="44" cy="44" r="34" strokeDasharray={`${(Math.max(0,Math.min(100,computedAvgScore))/100)*213.63} 213.63`} /></svg><span>{menteesLoading ? '…' : `${computedAvgScore}%`}</span></span>
          <span style={{minWidth:0,flex:1}}><span className="mm-mentee-metric-label">Avg Progress</span><strong>{menteesLoading ? 'Loading' : `${computedAvgScore}% Average`}</strong><small>Combined goal completion</small></span>
        </div>
      </div>


      <div className="mm-panel-card" style={cardStyle}>

        <div className="mm-section-heading"><span className="mm-section-eyebrow">MENTOR OVERVIEW</span><h3><User size={18}/> Mentor Profile & Workload</h3><p>Profile details and session workload, updated from your mentorship records.</p></div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 220px), 1fr))', gap: 14, marginTop: 16 }}>

          {[

            ['Full Name', u.fullName || displayName || 'Mentor'],

            ['University Email', u.email || '—'],

            ['Department / Specialization', u.department || 'Student Mentorship'],

            ['Phone / Contact', u.phone || 'Not provided'],

            ['Upcoming Sessions', upcomingSessions.length],

            ['Pending Requests', mentorSessions.filter((session) => session.status === 'pending').length],

            ['Completed Sessions', mentorSessions.filter((session) => session.status === 'completed').length],

            ['Mentees Requiring Attention', computedAlerts.length],

          ].map(([label, value]) => <div key={label} style={{ minWidth: 0, padding: 14, border: '1px solid #dbe7e1', borderRadius: 12, background: '#f6faf7', boxShadow: '0 3px 10px rgba(13,59,41,.035)' }}>

            <div style={{ color: '#64748b', fontSize: 12, marginBottom: 6 }}>{label}</div>

            <div style={{ color: '#0a2a33', fontSize: 14, fontWeight: 700, overflowWrap: 'anywhere' }}>{value}</div>

          </div>)}

        </div>

      </div>



      <div className="mm-panel-card" style={cardStyle}>

        <div className="mm-section-heading"><span className="mm-section-eyebrow">LIVE MENTEE MONITORING</span><h3><Users size={18}/> Assigned Mentees Workload</h3><p>Review student progress, risk signals and latest session activity.</p></div><div className="mm-workload-live" style={{marginTop:10,marginBottom:6}}><i/> Live monitoring · {menteesLoading ? 'Refreshing records…' : 'Records synced from mentor API'}</div>

        {menteesLoading && <p className="mm-muted">Loading assigned mentees…</p>}

        <div className="mm-workload-table-wrap" style={{ overflowX: 'auto', marginTop: 12 }}>

          <table style={{ width: '100%', minWidth: 680, borderCollapse: 'collapse', fontSize: 14, textAlign: 'left' }}>

            <thead><tr style={{ borderBottom: '2px solid #dbe7e1', color: '#64748b' }}>

              <th style={thStyle}>Student Name</th><th style={thStyle}>Roll No</th><th style={thStyle}>Tarbiyah Score</th><th style={thStyle}>Risk Status</th><th style={thStyle}>Last Session</th>

            </tr></thead>

            <tbody>

              {!menteesLoading && dashboardStats.length === 0 && <tr><td colSpan="5" style={{ padding: 24, textAlign: 'center', color: '#64748b' }}>No mentees are assigned to your account yet.</td></tr>}

              {dashboardStats.map((student) => {

                const risk = getRisk(student.st);

                const [riskColor, riskBg] = RISK_COLORS[risk] || RISK_COLORS.New;

                return <tr key={student.email} className="mm-mentee-workload-row" tabIndex={0} role="button" aria-label={`Open ${student.fullName || 'mentee'} details`} onClick={() => setSelectedStudent(student)} onKeyDown={(event) => { if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); setSelectedStudent(student); } }} style={{ borderBottom: '1px solid #dbe7e1', animationDelay: `${dashboardStats.indexOf(student) * 45}ms` }}>

                  <td style={{ ...tdStyle, fontWeight: 700 }}>{student.fullName || 'Mentee'} <ArrowUpRight size={13} style={{display:'inline',marginLeft:4,color:'#6f8a7c'}}/></td>

                  <td style={{ ...tdStyle, color: '#64748b' }}>{student.rollNo || '—'}</td>

                  <td style={{ ...tdStyle, fontWeight: 700, color: '#10b981' }}>{student.st.score}%</td>

                  <td style={tdStyle}><span style={badge(riskColor, riskBg)}>{risk}</span></td>

                  <td style={{ ...tdStyle, color: '#64748b' }}>{lastSessionOf(student.email)}</td>

                </tr>;

              })}

            </tbody>

          </table>

        </div>

      </div>



      <MenteeExplorer

        menteeStats={dashboardStats} riskOf={getRisk} RISK_COLORS={RISK_COLORS}

        goals={goals} onReview={reviewGoal} lastSessionOf={lastSessionOf}

        ui={ui} loading={menteesLoading}

      />

      {metricDetail && <MentorMetricModal type={metricDetail} students={dashboardStats} goals={goals} sessions={mentorSessions} alerts={computedAlerts} loading={menteesLoading} onClose={() => setMetricDetail('')} onStudentOpen={(student) => { setMetricDetail(''); setSelectedStudent(student); }} />}


      {selectedStudent && <MentorStudentDetail student={selectedStudent} goals={studentGoalsOf(selectedStudent)} sessions={studentSessionsOf(selectedStudent)} gStatus={gStatus} onClose={closeStudentModal} />}


    </div>}

  </>;

}



function MentorMessagePanel({ students, onSend }) {

  const [drafts, setDrafts] = useState({});

  const [busy, setBusy] = useState('');

  const [errors, setErrors] = useState({});



  const send = async (student) => {

    const email = String(student.email || '').trim().toLowerCase();

    const message = String(drafts[email] || '').trim();

    if (!message || busy) return;

    if (typeof onSend !== 'function') {

      setErrors((prev) => ({ ...prev, [email]: 'The notification handler is not connected.' }));

      return;

    }

    setBusy(email);

    setErrors((prev) => ({ ...prev, [email]: '' }));

    try {

      const ok = await onSend(student, message);

      if (ok) setDrafts((prev) => ({ ...prev, [email]: '' }));

      else setErrors((prev) => ({ ...prev, [email]: 'Message was not sent. Check the notification/API error above and try again.' }));

    } catch (error) {

      setErrors((prev) => ({ ...prev, [email]: error.message || 'Message could not be sent.' }));

    } finally {

      setBusy('');

    }

  };



  return <section className="mm-section mm-message-section">

    <div className="mm-section-heading"><span className="mm-section-eyebrow">Personal communication</span><h3><MessageSquare size={18}/> Send a direct student update</h3><p>Messages are submitted through the authenticated mentor notification API. Delivery by email or WhatsApp depends on backend configuration and student consent.</p></div>

    <div className="mm-message-grid">

      {students.map((student) => {

        const email = String(student.email || '').trim().toLowerCase();

        return <div className="mm-message-card" key={email}>

          <b style={{ fontSize: 13, color: '#183b35' }}>{student.fullName || student.email}</b>

          <div className="mm-muted">{student.email}</div>

          <textarea rows={3} maxLength={1000} value={drafts[email] || ''}

            onChange={(event) => setDrafts((prev) => ({ ...prev, [email]: event.target.value }))}

            placeholder="Write a reminder or session update…"

            style={{ width: '100%', boxSizing: 'border-box', marginTop: 10, padding: 10, border: '1px solid #d5e2db', borderRadius: 9, font: 'inherit', fontSize: 12, resize: 'vertical' }}/>

          {errors[email] && <p role="alert" className="mm-muted" style={{ color: '#b91c1c' }}>{errors[email]}</p>}

          <button type="button" className="mm-send-update-button" disabled={busy === email || !(drafts[email] || '').trim()}

            onClick={() => send(student)}

            style={{ display: 'inline-flex', alignItems: 'center', gap: 7, marginTop: 8, padding: '8px 11px', border: 0, borderRadius: 8, background: '#0b6b5c', color: '#fff', fontSize: 11, fontWeight: 800, cursor: 'pointer', opacity: busy === email ? .65 : 1 }}>

            <Send size={13}/>{busy === email ? 'Sending…' : 'Send notification'}

          </button>

        </div>;

      })}

    </div>

  </section>;

}



function MentorMetricModal({ type, students, goals, sessions, alerts, loading, onClose, onStudentOpen }){

  const titleMap = { assigned: 'Assigned students', goals: 'Average goal completion', requests: 'Pending requests', followup: 'Students needing follow-up' };

  const assigned = Array.isArray(students) ? students : [];

  const content = type === 'assigned' ? assigned : type === 'goals' ? assigned : type === 'requests' ? sessions.filter((session) => session.status === 'pending') : alerts;

  const studentFor = (email) => assigned.find((student) => String(student.email || '').toLowerCase() === String(email || '').toLowerCase());
  const lastSessionFor = (email) => sessions.filter((session) => String(session.menteeEmail || '').toLowerCase() === String(email || '').toLowerCase() && session.status === 'completed').sort((a, b) => `${b.date || ''}${b.time || ''}`.localeCompare(`${a.date || ''}${a.time || ''}`))[0]?.date || '—';

  return <div className="mm-modal-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose(); }}>

    <div className="mm-modal" role="dialog" aria-modal="true" aria-label={titleMap[type] || 'Metric details'}>

      <div className="mm-modal-header"><div><span className="mm-section-eyebrow" style={{ color: '#f3c63f' }}>DASHBOARD BREAKDOWN</span><h2 style={{ color: '#ffffff' }}>{titleMap[type] || 'Details'}</h2></div><button type="button" className="mm-modal-close" onClick={onClose} aria-label="Close details"><X size={18}/></button></div>

      <div className="mm-modal-body">

      {loading && <p className="mm-muted">Loading records…</p>}

      {!loading && type === 'assigned' && <div className="mm-modal-list">{assigned.length === 0 ? <div className="mm-empty-state">No assigned students.</div> : assigned.map((student) => <button className="mm-modal-row mm-modal-student-row" key={student.email} type="button" onClick={() => onStudentOpen(student)}><div><b>{student.fullName || 'Mentee'}</b><small>{student.email || 'Email unavailable'} · {student.department || student.program || 'Student'} · Roll: {student.rollNo || '—'} · Phone: {student.phone || '—'}</small><small>Goals: {student.st?.done ?? 0}/{student.st?.total ?? 0} completed · Last session: {lastSessionFor(student.email)}</small></div><strong>{student.st?.score ?? 0}%</strong><ArrowUpRight size={16}/></button>)}</div>}

      {!loading && type === 'goals' && <div className="mm-modal-list">{assigned.length === 0 ? <div className="mm-empty-state">No assigned students.</div> : assigned.map((student) => { const ownGoals = goals.filter((goal) => String(goal.ownerEmail || '').toLowerCase() === String(student.email || '').toLowerCase()); return <div className="mm-goal-breakdown" key={student.email}><div className="mm-modal-row"><div><b>{student.fullName || student.email}</b><small>{ownGoals.filter((goal) => (goal.status || (goal.done ? 'done' : 'pending')).toLowerCase() === 'done').length} of {ownGoals.length} goals completed</small></div><strong>{student.st?.score ?? 0}%</strong></div><div className="mm-progress-track"><div style={{ width: `${student.st?.score || 0}%` }}/></div>{ownGoals.length === 0 ? <div className="mm-goal-mini"><span>No goals added yet</span><span>—</span></div> : ownGoals.map((goal) => <div className="mm-goal-mini" key={goal.id || goal._id}><span>{goal.title || 'Untitled goal'}</span><span>{statusLabel(goal.status || (goal.done ? 'done' : 'pending'))}</span></div>)}</div>; })}</div>}

      {!loading && type === 'requests' && <div className="mm-modal-list">{content.length === 0 ? <div className="mm-empty-state">No pending requests right now.</div> : content.map((session) => <div className="mm-modal-row" key={session.id || session._id}><div><b>{session.topic || session.title || 'Mentoring session'}</b><small>{session.menteeName || studentFor(session.menteeEmail)?.fullName || session.menteeEmail || 'Student'} · {session.date || 'Date not set'} {session.time || ''}</small><p>{session.notes || session.menteeNotes || session.description || session.message || 'No request details provided.'}</p><div className="mm-record-meta"><span>Mode: {session.mode || '—'}</span><span>Location: {session.location || '—'}</span><span>Duration: {session.duration || '—'}</span><span>Mentor notes: {session.mentorNotes || '—'}</span></div></div><span className="mm-status-chip">{statusLabel(session.status)}</span></div>)}</div>}

      {!loading && type === 'followup' && <div className="mm-modal-list">{alerts.length === 0 ? <div className="mm-empty-state">No follow-up alerts.</div> : alerts.map((student) => <button className="mm-modal-row mm-modal-student-row" type="button" key={student.email} onClick={() => onStudentOpen(studentFor(student.email) || student)}><div><b>{student.fullName || student.email}</b><small>{(student.reasons || []).join(' · ') || 'Follow-up recommended'} · {student.email || 'Email unavailable'} · Roll: {student.rollNo || studentFor(student.email)?.rollNo || '—'}</small><small>Goals: {student.st?.done ?? studentFor(student.email)?.st?.done ?? 0}/{student.st?.total ?? studentFor(student.email)?.st?.total ?? 0} completed · Progress: {student.st?.score ?? studentFor(student.email)?.st?.score ?? 0}% · Last session: {lastSessionFor(student.email)}</small></div><span className="mm-status-chip mm-status-warning">Needs follow-up</span><ArrowUpRight size={16}/></button>)}</div>}

      </div>

    </div>

  </div>;

}





function MentorStudentDetail({ student, goals, sessions, gStatus, onClose }){

  const doneGoals = goals.filter((goal) => gStatus(goal) === 'done').length;

  const score = goals.length ? Math.round((doneGoals / goals.length) * 100) : 0;

  const safeText = (value, fallback = '—') => value == null || value === '' ? fallback : String(value);

  return <div className="mm-modal-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose(); }}>

    <div className="mm-modal mm-student-detail-modal" role="dialog" aria-modal="true" aria-label={`${student.fullName || 'Student'} details`}>

      <div className="mm-modal-header"><div><span className="mm-section-eyebrow" style={{ color: '#f3c63f' }}>STUDENT OVERVIEW</span><h2 style={{ color: '#ffffff' }}>{student.fullName || 'Mentee'}</h2><p style={{ color: '#e2ece6' }}>{safeText(student.email)}</p></div><button type="button" className="mm-modal-close" onClick={onClose} aria-label="Close student details"><X size={18}/></button></div>

      <div className="mm-modal-body">

      <div className="mm-student-summary-grid"><div><small>Goal completion</small><strong>{score}%</strong></div><div><small>Completed goals</small><strong>{doneGoals}/{goals.length}</strong></div><div><small>Roll number</small><strong>{safeText(student.rollNo)}</strong></div><div><small>Department / Program</small><strong>{safeText(student.department || student.program)}</strong></div><div><small>Contact</small><strong>{safeText(student.phone)}</strong></div></div>

      <section className="mm-detail-section"><h3><Target size={17}/> Goals</h3>{goals.length === 0 ? <div className="mm-empty-state">No goals added yet.</div> : <div className="mm-detail-list">{goals.map((goal) => { const status = gStatus(goal); const isDone = status === 'done'; return <article className="mm-detail-record" key={goal.id || goal._id}><div className="mm-record-title-row"><b>{goal.title || 'Untitled goal'}</b><span className={`mm-status-chip ${isDone ? 'mm-status-success' : status === 'missed' ? 'mm-status-warning' : ''}`}>{statusLabel(status)}</span></div><p>{safeText(goal.description || goal.target || goal.details, 'No description or target provided.')}</p><div className="mm-record-meta"><span>Progress: {safeText(goal.progress ?? goal.score, 'Not specified')}</span><span>Due: {safeText(goal.due || goal.deadline)}</span><span>Type: {safeText(goal.type)}</span></div>{goal.mentorReview && <p className="mm-record-note"><b>Mentor review:</b> {goal.mentorReview}</p>}{Array.isArray(goal.tasks) && goal.tasks.length > 0 && <div className="mm-goal-tasks"><b>Goal tasks ({goal.tasks.filter((task) => task.completed || task.done).length}/{goal.tasks.length} completed)</b>{goal.tasks.map((task) => <div key={task.id || task._id || task.title}><span>{task.title || task.name || 'Task'}</span><span>{task.completed || task.done ? 'Completed' : 'In progress'}</span></div>)}</div>}</article>; })}</div>}</section>

      <section className="mm-detail-section"><h3><Calendar size={17}/> Mentoring & counseling sessions</h3>{sessions.length === 0 ? <div className="mm-empty-state">No sessions recorded yet.</div> : <div className="mm-detail-list">{sessions.map((session) => <article className="mm-detail-record" key={session.id || session._id}><div className="mm-record-title-row"><b>{session.topic || session.title || session.type || 'Mentoring session'}</b><span className="mm-status-chip">{statusLabel(session.status)}</span></div><div className="mm-record-meta"><span><Clock size={13}/> {safeText(session.date)} {safeText(session.time, '')}</span><span>Mode: {safeText(session.mode || session.location)}</span></div><p>{safeText(session.notes || session.mentorNotes || session.menteeNotes || session.outcome || session.description, 'No notes or outcomes recorded.')}</p></article>)}</div>}</section>

      </div>

    </div>

  </div>;

}





function statusLabel(value){ return String(value || 'pending').replace(/[_-]/g, ' ').replace(/\b\w/g, (letter) => letter.toUpperCase()); }







function MenteeExplorer({ menteeStats, riskOf, RISK_COLORS, goals, onReview, lastSessionOf, ui = {}, loading = false }) {

  const {

    Search = SearchIconDefault, inputStyle = {}, badge = () => ({}),

    btnGhost = {}, btnSmall = () => ({}), gStatus = (goal) => goal.status || 'pending',

    fmtDate = (date) => date,

  } = ui;

  const [query, setQuery] = useState('');

  const [riskFilter, setRiskFilter] = useState('all');

  const [goalFilter, setGoalFilter] = useState('all');

  const [openStudent, setOpenStudent] = useState(null);

  const [drafts, setDrafts] = useState({});

  const [savingGoal, setSavingGoal] = useState('');

  const [saveErrors, setSaveErrors] = useState({});



  const rows = menteeStats.filter((student) => {

    const searchable = `${student.fullName || ''} ${student.rollNo || ''} ${student.department || ''} ${student.email || ''}`.toLowerCase();

    if (query && !searchable.includes(query.toLowerCase())) return false;

    if (riskFilter !== 'all' && riskOf(student.st) !== riskFilter) return false;

    const ownGoals = goals.filter((goal) => String(goal.ownerEmail || '').toLowerCase() === String(student.email || '').toLowerCase());

    if (goalFilter === 'pending' && !ownGoals.some((goal) => gStatus(goal) === 'pending')) return false;

    if (goalFilter === 'missed' && !ownGoals.some((goal) => gStatus(goal) === 'missed')) return false;

    if (goalFilter === 'done' && !ownGoals.some((goal) => gStatus(goal) === 'done')) return false;

    return true;

  });



  const saveReview = async (goal, decision) => {

    const id = String(goal.id || goal._id || '');

    const text = String(drafts[id] || '').trim();

    if (!id || (!text && !decision) || savingGoal) return;

    if (typeof onReview !== 'function') {

      setSaveErrors((prev) => ({ ...prev, [id]: 'Goal review API handler is not connected.' }));

      return;

    }

    setSavingGoal(id);

    setSaveErrors((prev) => ({ ...prev, [id]: '' }));

    try {

      const saved = await onReview(id, text, decision);

      if (saved === false) {

        setSaveErrors((prev) => ({ ...prev, [id]: 'Review was not saved to the server. Please try again.' }));

      } else {

        setDrafts((prev) => ({ ...prev, [id]: '' }));

      }

    } catch (error) {

      setSaveErrors((prev) => ({ ...prev, [id]: error.message || 'Review could not be saved.' }));

    } finally {

      setSavingGoal('');

    }

  };



  return <div className="mm-panel-card" style={ui.cardStyle || {}}>

    <div className="mm-section-heading"><span className="mm-section-eyebrow">GOAL REVIEW WORKSPACE</span><h3 style={{color:'#ffffff'}}><Search size={18} color="#f3c63f"/> Search mentees & review goals</h3><p style={{color:'#e2ece6'}}>Filter assigned students by identity, risk and goal status. Reviews and guidance are saved through the authenticated Goals API.</p></div>

    <div className="mm-goal-filter-grid" style={{ display: 'grid', gridTemplateColumns: 'minmax(0,1fr) minmax(140px,180px) minmax(150px,190px)', gap: 10, margin: '14px 0' }}>

      <input style={inputStyle} placeholder="Search name, roll no, department…" value={query} onChange={(event) => setQuery(event.target.value)}/>

      <select style={inputStyle} value={riskFilter} onChange={(event) => setRiskFilter(event.target.value)}>

        <option value="all">All risk levels</option><option value="At-Risk">At-Risk</option><option value="Moderate">Moderate</option><option value="Low">Low</option><option value="New">New</option>

      </select>

      <select style={inputStyle} value={goalFilter} onChange={(event) => setGoalFilter(event.target.value)}>

        <option value="all">Any goal status</option><option value="pending">Has pending goals</option><option value="missed">Has missed goals</option><option value="done">Has completed goals</option>

      </select>

    </div>

    {loading && <p className="mm-muted">Loading assigned students…</p>}

    {!loading && rows.length === 0 && <p style={{ color: '#64748b', fontSize: 14, margin: 0 }}>No mentees match these filters.</p>}

    <div style={{ display: 'grid', gap: 10 }}>

      {rows.map((student) => {

        const risk = riskOf(student.st);

        const [riskColor, riskBg] = RISK_COLORS[risk] || RISK_COLORS.New;

        const ownGoals = goals.filter((goal) => String(goal.ownerEmail || '').toLowerCase() === String(student.email || '').toLowerCase());

        return <div key={student.email} className="mm-goal-review-card" style={{ border: '1px solid #dbe7e1', borderRadius: 12, background: '#f6faf7', padding: '12px 14px' }}>

          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>

            <div><b style={{ color: '#0a2a33' }}>{student.fullName || 'Mentee'}</b><div style={{ fontSize: 12, color: '#64748b' }}>{student.department || 'No department'} · {student.st.done}/{student.st.total} goals · last session: {lastSessionOf(student.email)}</div></div>

            <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>

              <span style={badge(riskColor, riskBg)}>{risk}</span><b style={{ color: '#10b981' }}>{student.st.score}%</b>

              <button type="button" style={btnGhost} onClick={() => setOpenStudent(openStudent === student.email ? null : student.email)}>{openStudent === student.email ? 'Hide goals' : 'Review goals'}</button>

            </div>

          </div>

          {openStudent === student.email && <div style={{ marginTop: 12, display: 'grid', gap: 8 }}>

            {ownGoals.length === 0 && <p style={{ margin: 0, fontSize: 13, color: '#64748b' }}>This student has not added any goals yet.</p>}

            {ownGoals.map((goal) => {

              const id = String(goal.id || goal._id);

              const status = gStatus(goal);

              const [statusColor, statusBg] = status === 'done' ? ['#047857', 'rgba(16,185,129,.15)'] : status === 'missed' ? ['#b91c1c', 'rgba(239,68,68,.15)'] : ['#b45309', 'rgba(245,158,11,.15)'];

              return <div key={id} style={{ background: '#fff', border: '1px solid #dbe7e1', borderRadius: 10, padding: '10px 12px' }}>

                <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>

                  <b style={{ fontSize: 13 }}>{goal.title}</b><span style={badge(statusColor, statusBg)}>{status}</span>

                  {goal.type && <span style={badge('#08594d', 'rgba(13,136,115,.12)')}>{goal.type}</span>}

                  {goal.due && <span style={badge('#475569', 'rgba(100,116,139,.15)')}>Due {fmtDate(goal.due)}</span>}

                  {goal.approvalStatus === 'approved' && <span style={badge('#047857', 'rgba(16,185,129,.15)')}>Approved</span>}

                  {goal.approvalStatus === 'rejected' && <span style={badge('#b91c1c', 'rgba(239,68,68,.12)')}>Changes requested</span>}

                </div>

                {goal.mentorReview && <p style={{ margin: '8px 0 0', fontSize: 12, color: '#334155' }}>Your review: {goal.mentorReview}</p>}

                <div style={{ display: 'flex', gap: 8, marginTop: 8, flexWrap: 'wrap' }}>

                  <input style={{ ...inputStyle, padding: '8px 10px', flex: '1 1 220px' }} maxLength={2000} placeholder="Add feedback on this goal…" value={drafts[id] ?? ''} onChange={(event) => setDrafts((prev) => ({ ...prev, [id]: event.target.value }))}/>

                  <button type="button" style={btnSmall('#0b6b5c')} disabled={savingGoal === id || !(drafts[id] || '').trim()} onClick={() => saveReview(goal)}>{savingGoal === id ? 'Saving…' : 'Save review'}</button>

                  <button type="button" style={btnSmall('#047857')} disabled={savingGoal === id || goal.approvalStatus === 'approved'} onClick={() => saveReview(goal, 'approved')}>Approve</button>

                  <button type="button" style={btnSmall('#b45309')} disabled={savingGoal === id || goal.approvalStatus === 'rejected'} onClick={() => saveReview(goal, 'rejected')}>Request changes</button>

                </div>

                {saveErrors[id] && <p role="alert" style={{ margin: '6px 0 0', color: '#b91c1c', fontSize: 12 }}>{saveErrors[id]}</p>}

              </div>;

            })}

          </div>}

        </div>;

      })}

    </div>

  </div>;

}
