import { Target, CalendarDays, MessageSquare, ArrowUpRight, BookOpen, Heart, Sparkles, Trophy, Flame, Clock3, CheckCircle2, Compass, Leaf } from 'lucide-react';

export default function MenteeDashboard(props) {
  const { role, tab, my, displayName, setActiveTab, myGoals, GOAL_TYPES, gStatus, todayKey, mentorNameOf, mySessions, ProgressRing, StudentAchievements, btnPrimary, inputStyle, studentRating, setStudentRating, studentReflection, setStudentReflection, setNotice, setStudentFeedback, studentFeedback, u } = props;
  const upcoming = mySessions.filter(x => x.status !== 'cancelled' && x.date >= todayKey()).sort((a,b)=>`${a.date} ${a.time}`.localeCompare(`${b.date} ${b.time}`)).slice(0,3);
  const goals = myGoals.slice(0,4);
  // Growth score: share of goals from the last 90 days (created, due or completed) that are done.
  const since = Date.now() - 90 * 24 * 60 * 60 * 1000;
  const recentGoals = myGoals.filter((g) => {
    const created = g.createdAt ? new Date(g.createdAt).getTime() : Date.now();
    const completed = g.completedAt ? new Date(g.completedAt).getTime() : 0;
    const due = g.due ? new Date(g.due).getTime() : 0;
    return created >= since || completed >= since || due >= since;
  });
  const growthScore = recentGoals.length ? Math.round((recentGoals.filter((g) => gStatus(g) === "done").length / recentGoals.length) * 100) : 0;
  const stats = [
    {label:'Goals completed',value:my.done,note:`of ${my.total} goals`,icon:Target,tone:'mint'},
    {label:'Active goals',value:my.pending,note:'in your growth plan',icon:Leaf,tone:'lavender'},
    {label:'Sessions attended',value:my.attended,note:'with your mentors',icon:CalendarDays,tone:'peach'},
    {label:'Growth score',value:`${growthScore}%`,note:'goals completed in the last 90 days',icon:Trophy,tone:'gold'}
  ];
  if (!(role === 'mentee' && tab === 'overview')) return null;
  return <div className="mx-dashboard mx-dashboard-v2">
    <section className="mx2-hero">
      <div className="mx2-hero-copy">
        <span className="mx2-eyebrow">YOUR PERSONAL GROWTH SPACE</span>
        <h1>Assalamu Alaikum, <em>{displayName.split(' ')[0]}.</em></h1>
        <p>A thoughtful space to build good habits, learn with guidance, and make steady progress — one meaningful step at a time.</p>
        <div style={{ display: 'flex', alignItems: 'center', gap: 9, flexWrap: 'wrap' }}>
          <button className="mx2-primary" onClick={()=>setActiveTab('goals')}>Continue my journey <ArrowUpRight size={17}/></button>
        </div>
      </div>
      <div className="mx2-hero-art" aria-hidden="true"><div className="mx2-sun"/><div className="mx2-arch"><span>✦</span></div><div className="mx2-art-caption">LEARN <i/> REFLECT <i/> GROW</div></div>
      <div className="mx2-hero-index">01 <span>/ YOUR JOURNEY</span></div>
    </section>

    <section className="mx2-overview-head"><div><span className="mx2-eyebrow">AT A GLANCE</span><h2>Your growth, in focus.</h2><p>Small consistent actions create lasting change.</p></div><div className="mx2-overview-note"><Sparkles size={17}/><span>Keep showing up for yourself.</span></div></section>

    <section className="mx2-metrics">{stats.map(({label,value,note,icon:Icon,tone},i)=><article className={`mx2-metric mx2-${tone}`} key={label}><div className="mx2-metric-top"><span className="mx2-metric-index">0{i+1}</span><span className="mx2-metric-icon"><Icon size={20}/></span></div><strong>{value}</strong><b>{label}</b><small>{note}</small></article>)}</section>

    <section className="mx2-progress-card"><div className="mx2-progress-copy"><span className="mx2-eyebrow">THE BIG PICTURE</span><h2>Progress that matters.</h2><p>Your overall growth reflects the goals you complete and the habits you nurture along the way.</p><div className="mx2-progress-legend"><span><i/> Completed goals</span><span><i/> Areas to nurture</span></div></div><div className="mx2-progress-score"><ProgressRing percent={my.score}/><b>Overall progress</b><small>Your journey so far</small></div><div className="mx2-category-list">{GOAL_TYPES.slice(0,3).map((category,i)=>{const items=myGoals.filter(g=>g.type===category);const done=items.filter(g=>gStatus(g)==='done').length;const pct=items.length?Math.round(done/items.length*100):0;return <div className="mx2-category" key={category}><div><span>{category}</span><b>{pct}%</b></div><div className="mx2-bar"><i style={{width:`${pct}%`}}/></div></div>})}</div></section>

    <section className="mx2-workspace">
      <article className="mx2-content-card"><header className="mx2-card-header"><div><span className="mx2-eyebrow">KEEP YOUR MOMENTUM</span><h3><Target size={20}/> Active goals</h3><p>The intentions you're currently working toward.</p></div><button onClick={()=>setActiveTab('goals')}>View all <ArrowUpRight size={16}/></button></header>
        {goals.length?goals.map((g,i)=>{const done=gStatus(g)==='done';const pct=done?100:Math.max(12,Math.min(88,Number(g.progress)||35));return <div className="mx2-goal" key={g.id||i}><div className={`mx2-goal-number ${done?'is-done':''}`}>{done?<CheckCircle2 size={18}/>:String(i+1).padStart(2,'0')}</div><div className="mx2-goal-main"><b>{g.title||g.name||'Personal growth goal'}</b><span>{g.type||'Personal development'}</span><div className="mx2-bar"><i style={{width:`${pct}%`}}/></div></div><strong>{pct}%</strong></div>}) : <div className="mx2-empty"><Compass size={28}/><b>Your next chapter starts here.</b><p>Create a goal to begin tracking your progress.</p><button onClick={()=>setActiveTab('goals')}>Create your first goal</button></div>}
      </article>
      <article className="mx2-content-card mx2-session-card"><header className="mx2-card-header"><div><span className="mx2-eyebrow">MAKE TIME TO GROW</span><h3><CalendarDays size={20}/> Upcoming sessions</h3><p>Your next opportunities to learn with a mentor.</p></div><button onClick={()=>setActiveTab('sessions')}>Book session <ArrowUpRight size={16}/></button></header>
        {upcoming.length?upcoming.map((s,i)=><div className="mx2-session" key={s.id}><div className="mx2-date"><b>{new Date(`${s.date}T12:00:00`).toLocaleDateString(undefined,{day:'2-digit'})}</b><span>{new Date(`${s.date}T12:00:00`).toLocaleDateString(undefined,{month:'short'})}</span></div><div className="mx2-session-main"><b>{s.topic||'Mentorship session'}</b><span>With {mentorNameOf(s.mentorEmail)}</span><small><Clock3 size={14}/>{s.time} <i/> {s.status||'Pending'}</small></div><span className="mx2-session-tag">{i===0?'NEXT':'UPCOMING'}</span></div>):<div className="mx2-empty"><CalendarDays size={28}/><b>No sessions scheduled yet</b><p>Connect with a mentor and reserve time for your growth.</p><button onClick={()=>setActiveTab('sessions')}>Explore mentors</button></div>}
      </article>
    </section>

    <section className="mx2-bottom-grid"><article className="mx2-content-card mx2-achievements"><header className="mx2-card-header"><div><span className="mx2-eyebrow">CELEBRATE YOUR PROGRESS</span><h3><Trophy size={20}/> Achievements</h3><p>Every milestone is worth recognising.</p></div><button onClick={()=>setActiveTab('achievements')}>See all <ArrowUpRight size={16}/></button></header><StudentAchievements stats={my} compact/></article>
      <article className="mx2-reflection"><div className="mx2-reflection-mark"><BookOpen size={22}/></div><span className="mx2-eyebrow">A MOMENT FOR YOURSELF</span><h3>Pause. Reflect. Reset.</h3><p>Notice what went well today and choose one intention for tomorrow.</p><label>How helpful has your journey been?</label><select value={studentRating} onChange={e=>setStudentRating(e.target.value)} style={inputStyle}><option value="5">Very helpful</option><option value="4">Helpful</option><option value="3">Okay</option><option value="2">Not very helpful</option><option value="1">Not helpful</option></select><textarea value={studentReflection} onChange={e=>setStudentReflection(e.target.value)} rows={3} placeholder="Write a thought, lesson or intention..."/><button onClick={()=>{if(!studentReflection.trim()){setNotice({type:'error',text:'Please write a short reflection before saving.'});return;}setStudentFeedback(prev=>[{id:Date.now().toString(),ownerEmail:u.email,rating:Number(studentRating),text:studentReflection.trim(),createdAt:new Date().toISOString()},...prev]);setStudentReflection('');setNotice({type:'success',text:'Your reflection has been saved on this device.'});}}>Save reflection <ArrowUpRight size={16}/></button>{studentFeedback.filter(f=>f.ownerEmail===u.email).slice(0,1).map(f=><small key={f.id}>Last reflection · {new Date(f.createdAt).toLocaleDateString()}</small>)}</article>
    </section>
    <div className="mx2-quote"><span>“Indeed, with hardship comes ease.”</span><small>QUR’AN 94:6</small></div>
  </div>;
}
