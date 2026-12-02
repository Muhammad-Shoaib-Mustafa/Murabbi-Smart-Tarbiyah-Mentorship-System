import React from 'react';
import {
  BarChart3, ShieldCheck, Shuffle, CalendarDays, ClipboardList,
  HandHeart, FileText, Settings, Users, BellRing, LineChart
} from 'lucide-react';

/** Administrator sidebar. Items/routes remain registered in App.jsx. */
export default function AdminDashboard({ tab, setActiveTab, navBtnStyle }) {
  const items = [
    { tab: 'overview', label: 'System Overview', icon: BarChart3 },
    { tab: 'analytics', label: 'Institutional Analytics', icon: LineChart },
    { tab: 'users', label: 'User Management', icon: ShieldCheck },
    { tab: 'allocations', label: 'Mentor Allocations', icon: Shuffle },
    { tab: 'events', label: 'Events Management', icon: CalendarDays },
    { tab: 'volunteer-registrations', label: 'Volunteer Registrations', icon: Users },
    { tab: 'participation', label: 'Participation Records', icon: ClipboardList },
    { tab: 'counseling', label: 'Counseling Requests', icon: HandHeart },
    { tab: 'risk-alerts', label: 'Risk Alerts', icon: BellRing },
    { tab: 'reports', label: 'Reports & Analytics', icon: FileText },
    { tab: 'settings', label: 'System Settings', icon: Settings },
  ];

  // Admin navigation intentionally has no notification sender route.
  // Role-targeted announcements are composed only in System Settings.
  return (
    <nav aria-label="Administrator navigation" className="murabbi-admin-sidebar-nav" style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
      {items.map(({ tab: targetTab, label, icon: Icon }) => {
        const active = tab === targetTab;
        return (
          <button
            key={targetTab}
            type="button"
            onClick={() => setActiveTab(targetTab)}
            style={{
              ...navBtnStyle(active),
              width: '100%', boxSizing: 'border-box', display: 'flex',
              alignItems: 'center', gap: '11px', textAlign: 'left',
              transition: 'all 0.2s ease'
            }}
            aria-current={active ? 'page' : undefined}
          >
            <Icon size={18} strokeWidth={2} />
            <span>{label}</span>
          </button>
        );
      })}
    <style>{`
      .murabbi-admin-sidebar-nav button:hover:not([aria-current="page"]){
        background:rgba(255,255,255,.055)!important;
        color:#f8faf9!important;
      }
      .murabbi-admin-sidebar-nav button:focus-visible{
        outline:2px solid rgba(214,173,89,.8);outline-offset:2px;
      }
    `}</style>
    </nav>
  );
}
