import React, { useMemo } from 'react';
import { Target, Plus, Check, CheckCircle, XCircle, Clock, Pencil, Trash2, RotateCcw, X, CalendarDays, Bell, ListChecks, TrendingUp, Sparkles } from 'lucide-react';

const panel = { background: '#fff', border: '1px solid #dce8e1', borderRadius: 16, padding: 18, boxShadow: '0 8px 24px rgba(9,65,54,.045)' };
const field = { width: '100%', minWidth: 0, border: '1px solid #d6e2db', borderRadius: 10, padding: '11px 12px', background: '#fff', color: '#183b35', font: 'inherit', fontSize: 13, boxSizing: 'border-box' };
const smallLabel = { display: 'block', marginBottom: 6, color: '#52665f', fontSize: 11, fontWeight: 800, letterSpacing: '.045em', textTransform: 'uppercase' };

export default function MenteeGoals(props) {
  const {
    role, tab, my, myGoals, GOAL_TYPES, gStatus, goalFilter, setGoalFilter, goalSearch, setGoalSearch,
    goalPrioFilter, setGoalPrioFilter, cardStyle, cardTitleStyle, badge, metricLabelStyle, metricValueStyle,
    inputStyle, goalTitle, setGoalTitle, goalDescription = '', setGoalDescription = () => {},
    goalTasksDraft = '', setGoalTasksDraft = () => {}, goalStartDate = '', setGoalStartDate = () => {},
    goalReminderAt = '', setGoalReminderAt = () => {}, goalReminderFrequency = 'once', setGoalReminderFrequency = () => {}, goalType, setGoalType, goalPriority, setGoalPriority,
    goalDue, setGoalDue, todayKey, btnPrimary, addGoal, modeBtnStyle, editGoalId, goalDraft,
    setGoalDraft, saveGoalEdit, setEditGoalId, btnSmall, btnGhost, PRIORITY_COLORS, fmtDate,
    setGoalStatus, deleteGoal, toggleGoalTask = () => {}, goalServerReady = false
  } = props;

  const taskStats = useMemo(() => {
    const all = myGoals.flatMap(g => g.tasks || []);
    const completed = all.filter(t => t.completed).length;
    return { total: all.length, completed, percent: all.length ? Math.round(completed / all.length * 100) : 0 };
  }, [myGoals]);
  const weekly = useMemo(() => {
    const days = Array.from({ length: 7 }, (_, i) => {
      const d = new Date(); d.setDate(d.getDate() - (6 - i));
      const key = `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
      const count = myGoals.reduce((n, g) => n + (g.tasks || []).filter(t => t.completedAt && String(t.completedAt).slice(0,10) === key).length, 0);
      return { label: d.toLocaleDateString('en', { weekday: 'short' }), count };
    });
    return days;
  }, [myGoals]);
  const maxWeekly = Math.max(1, ...weekly.map(x => x.count));

  if (role !== 'mentee' || tab !== 'goals') return null;
  const level = my.total === 0 ? 'Not started' : my.score >= 80 ? 'Excellent' : my.score >= 50 ? 'On track' : 'Needs focus';
  const cats = GOAL_TYPES.map(c => {
    const items = myGoals.filter(g => g.type === c);
    const done = items.filter(g => gStatus(g) === 'done').length;
    return { name: c, total: items.length, done, pct: items.length ? Math.round(done / items.length * 100) : 0 };
  }).filter(x => x.total);
  const order = { pending: 0, done: 1, missed: 2 };
  const shown = myGoals.filter(g => goalFilter === 'all' || gStatus(g) === goalFilter)
    .filter(g => (!goalSearch || g.title.toLowerCase().includes(goalSearch.toLowerCase())) && (goalPrioFilter === 'all' || (g.priority || 'Medium') === goalPrioFilter))
    .sort((a,b) => order[gStatus(a)] - order[gStatus(b)] || (a.due || '9999').localeCompare(b.due || '9999'));
  const filters = [['all','All',my.total],['pending','In progress',my.pending],['done','Completed',my.done],['missed','Missed',my.missed]];

  return <div className="mg-page">
    <section className="mg-hero">
      <div><span className="mg-eyebrow">YOUR PERSONAL GROWTH PLAN</span><h2>Goals & Tarbiyah</h2><p>Turn meaningful intentions into small actions, track your milestones and build consistency one day at a time.</p></div>
      <div className="mg-hero-score"><strong>{my.score}%</strong><span>Goal completion</span><div className="mg-ring"><div style={{ '--progress': `${my.score}%` }}><b>{my.score}%</b></div></div></div>
    </section>

    <section className="mg-metrics">
      {[['Total goals',my.total,Target,'#0b6b5c'],['Completed',my.done,CheckCircle,'#16835e'],['In progress',my.pending,Clock,'#b7791f'],['Milestones done',`${taskStats.completed}/${taskStats.total}`,ListChecks,'#2563a6']].map(([label,value,Icon,color]) => <div className="mg-metric" key={label}><span style={{color}}><Icon size={19}/></span><small>{label}</small><strong>{value}</strong></div>)}
    </section>

    <section className="mg-analytics">
      <div className="mg-card"><div className="mg-card-heading"><div><span className="mg-icon"><TrendingUp size={17}/></span><h3>Weekly consistency</h3></div><span className="mg-muted">Last 7 days</span></div>
        <div className="mg-week-chart">{weekly.map(d => <div className="mg-week-col" key={d.label}><div className="mg-week-track"><div style={{height:`${Math.max(d.count ? 12 : 3, d.count/maxWeekly*100)}%`}} /></div><b>{d.count}</b><small>{d.label}</small></div>)}</div>
        <p className="mg-muted">Milestones are counted on the day you mark them complete.</p>
      </div>
      <div className="mg-card"><div className="mg-card-heading"><div><span className="mg-icon gold"><Sparkles size={17}/></span><h3>Progress by category</h3></div><span className="mg-muted">{cats.length} active categories</span></div>
        {cats.length ? <div className="mg-category-list">{cats.map(x => <div key={x.name}><div className="mg-category-label"><b>{x.name}</b><span>{x.done}/{x.total} · {x.pct}%</span></div><div className="mg-track"><div style={{width:`${x.pct}%`}}/></div></div>)}</div> : <p className="mg-empty-inline">Your category chart will appear after you add a goal.</p>}
      </div>
    </section>

    <form onSubmit={addGoal} className="mg-card mg-create">
      <div className="mg-card-heading"><div><span className="mg-icon"><Plus size={17}/></span><h3>Create a complete goal</h3></div><span className="mg-muted">Plan · Act · Review</span></div>
      <div className="mg-form-grid">
        <label className="mg-span-2"><span style={smallLabel}>Goal title</span><input required maxLength={160} style={field} value={goalTitle} onChange={e=>setGoalTitle(e.target.value)} placeholder="e.g. Improve time management" /></label>
        <label className="mg-span-2"><span style={smallLabel}>Purpose / description</span><textarea maxLength={1500} rows={2} style={{...field,resize:'vertical'}} value={goalDescription} onChange={e=>setGoalDescription(e.target.value)} placeholder="Why is this goal important, and what change do you want to make?" /></label>
        <label><span style={smallLabel}>Category</span><select style={field} value={goalType} onChange={e=>setGoalType(e.target.value)}>{GOAL_TYPES.map(x=><option key={x}>{x}</option>)}</select></label>
        <label><span style={smallLabel}>Priority</span><select style={field} value={goalPriority} onChange={e=>setGoalPriority(e.target.value)}><option>High</option><option>Medium</option><option>Low</option></select></label>
        <label><span style={smallLabel}>Start date</span><input type="date" style={field} value={goalStartDate} min={todayKey()} onChange={e=>setGoalStartDate(e.target.value)} /></label>
        <label><span style={smallLabel}>Target date</span><input type="date" style={field} value={goalDue} min={goalStartDate || todayKey()} onChange={e=>setGoalDue(e.target.value)} /></label>
        <label><span style={smallLabel}><Bell size={12} style={{verticalAlign:'-2px'}}/> First reminder</span><input type="datetime-local" style={field} value={goalReminderAt} min={new Date(Date.now()+60000).toISOString().slice(0,16)} onChange={e=>setGoalReminderAt(e.target.value)} /></label>
        <label><span style={smallLabel}>Repeat reminder</span><select style={field} value={goalReminderFrequency} onChange={e=>setGoalReminderFrequency(e.target.value)}><option value="once">Once only</option><option value="daily">Daily</option><option value="weekly">Weekly</option></select></label>
        <div className="mg-span-2"><small className="mg-help">Reminders are sent through Murabbi notifications. Email, push and WhatsApp require their respective services and user permission.</small></div>
        <label className="mg-span-2"><span style={smallLabel}>Milestones / small tasks (one per line)</span><textarea rows={4} maxLength={3000} style={{...field,resize:'vertical'}} value={goalTasksDraft} onChange={e=>setGoalTasksDraft(e.target.value)} placeholder={'Create a weekly plan\nFollow the plan for 5 days\nReview progress every Sunday'} /><small className="mg-help">Add up to 30 small steps. Your goal progress updates as you complete them.</small></label>
      </div>
      <div className="mg-create-footer"><span className="mg-muted">{goalTasksDraft.split('\n').filter(x=>x.trim()).length} milestones added</span><button type="submit" className="mg-primary"><Plus size={16}/> Create goal</button></div>
    </form>

    <section className="mg-card">
      <div className="mg-card-heading"><div><span className="mg-icon"><Target size={17}/></span><h3>Your goals</h3></div><span className={`mg-sync ${goalServerReady?'online':'local'}`}><i/>{goalServerReady?'MongoDB synced':'Local / awaiting API'}</span></div>
      <div className="mg-filters">{filters.map(([key,label,count])=><button key={key} type="button" className={goalFilter===key?'active':''} onClick={()=>setGoalFilter(key)}>{label}<b>{count}</b></button>)}<span className="mg-filter-spacer"/><input style={{...field,maxWidth:240}} placeholder="Search goals..." value={goalSearch} onChange={e=>setGoalSearch(e.target.value)}/><select style={{...field,maxWidth:150}} value={goalPrioFilter} onChange={e=>setGoalPrioFilter(e.target.value)}><option value="all">Any priority</option><option>High</option><option>Medium</option><option>Low</option></select></div>
      <div className="mg-goal-list">
        {!shown.length && <div className="mg-empty"><Target size={30}/><b>{myGoals.length?'No matching goals':'Your first goal starts here'}</b><span>{myGoals.length?'Try changing the filters.':'Create a goal above and break it into achievable milestones.'}</span></div>}
        {shown.map(g=>{
          const st=gStatus(g); const priority=g.priority||'Medium'; const tasks=g.tasks||[]; const completed=tasks.filter(t=>t.completed).length; const pct=tasks.length?Math.round(completed/tasks.length*100):(st==='done'?100:0); const overdue=st==='pending'&&g.due&&g.due<todayKey();
          if(editGoalId===g.id) return <div className="mg-edit" key={g.id}><input style={field} value={goalDraft.title} onChange={e=>setGoalDraft({...goalDraft,title:e.target.value})}/><div className="mg-edit-grid"><select style={field} value={goalDraft.type} onChange={e=>setGoalDraft({...goalDraft,type:e.target.value})}>{GOAL_TYPES.map(x=><option key={x}>{x}</option>)}</select><select style={field} value={goalDraft.priority} onChange={e=>setGoalDraft({...goalDraft,priority:e.target.value})}><option>High</option><option>Medium</option><option>Low</option></select><input type="date" style={field} value={goalDraft.due} onChange={e=>setGoalDraft({...goalDraft,due:e.target.value})}/></div><div className="mg-actions"><button type="button" className="mg-primary" onClick={saveGoalEdit}><Check size={15}/> Save changes</button><button type="button" className="mg-secondary" onClick={()=>setEditGoalId(null)}>Cancel</button></div></div>;
          return <article className={`mg-goal ${st}`} key={g.id}>
            <div className="mg-goal-top"><div className="mg-goal-title"><span className={`mg-status-icon ${st}`}>{st==='done'?<CheckCircle size={18}/>:st==='missed'?<XCircle size={18}/>:<Clock size={18}/>}</span><div><h4>{g.title}</h4><p>{g.description||'Keep moving forward with one small step at a time.'}</p></div></div><div className="mg-tags"><span className="mg-tag">{g.type}</span><span className={`mg-tag priority-${priority.toLowerCase()}`}>{priority}</span><span className={`mg-tag ${overdue?'late':''}`}>{overdue?'Overdue':g.due?`Due ${fmtDate(g.due)}`:'No target date'}</span></div></div>
            <div className="mg-goal-progress"><div><b>Goal progress</b><span>{tasks.length?`${completed}/${tasks.length} milestones · ${pct}%`:st==='done'?'Completed':'No milestones added'}</span></div><div className="mg-track"><div style={{width:`${pct}%`}}/></div></div>
            {tasks.length>0&&<div className="mg-milestones"><div className="mg-milestone-heading"><b><ListChecks size={14}/> Milestones</b><small>{completed} completed · {tasks.length-completed} remaining</small></div>{tasks.map(t=><label className={`mg-task ${t.completed?'checked':''}`} key={t._id||t.id}><input type="checkbox" checked={Boolean(t.completed)} onChange={e=>toggleGoalTask(g.id,t._id||t.id,e.target.checked)}/><span>{t.title}</span>{t.completed&&<Check size={14}/>}</label>)}</div>}
            {g.approvalStatus==='approved'&&<div className="mg-review"><b>Approved by your mentor</b></div>}{g.approvalStatus==='rejected'&&<div className="mg-review" style={{borderColor:'#fcd34d'}}><b>Your mentor asked for changes to this goal</b></div>}{g.mentorReview&&<div className="mg-review"><b>Mentor guidance</b><p>{g.mentorReview}</p></div>}
            <div className="mg-goal-footer"><span className="mg-muted">{g.reminderAt?`Reminder: ${new Date(g.reminderAt).toLocaleString()}`:'No reminder set'}</span><div className="mg-actions">{st==='pending'?<><button type="button" className="mg-primary small" onClick={()=>setGoalStatus(g.id,'done')}><Check size={14}/> Complete</button><button type="button" className="mg-secondary small" onClick={()=>setGoalStatus(g.id,'missed')}><X size={14}/> Missed</button></>:<button type="button" className="mg-secondary small" onClick={()=>setGoalStatus(g.id,'pending')}><RotateCcw size={13}/> Undo</button>}<button type="button" className="mg-icon-button" title="Edit goal" onClick={()=>{setEditGoalId(g.id);setGoalDraft({title:g.title,type:g.type,priority:g.priority||'Medium',due:g.due||''});}}><Pencil size={15}/></button><button type="button" className="mg-icon-button danger" title="Delete goal" onClick={()=>deleteGoal(g.id)}><Trash2 size={15}/></button></div></div>
          </article>;
        })}
      </div>
    </section>
  </div>;
}
