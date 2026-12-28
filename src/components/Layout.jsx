import { useEffect, useState } from 'react';
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import api from '../api';

const nav = [
  { to: '/', label: 'Dashboard', icon: '⌂' },
  { to: '/pos', label: 'POS Billing', icon: '₹' },
  { to: '/orders', label: 'Orders', icon: '🧾' },
  { to: '/kitchen', label: 'Kitchen / KOT', icon: '🍳' },
  { to: '/tables', label: 'Tables & QR', icon: '▦' },
  { to: '/menu', label: 'Food Menu', icon: '☰' },
  { to: '/offers', label: 'Offers & Coupons', icon: '%' },
  { to: '/customers', label: 'Customers', icon: '👤' },
  { to: '/inventory', label: 'Inventory', icon: '📦' },
  { to: '/reservations', label: 'Reservations', icon: '📅' },
  { to: '/online-orders', label: 'Online Orders', icon: '🌐' },
  { to: '/staff', label: 'Staff & Attendance', icon: '🪪' },
  { to: '/reports', label: 'Reports', icon: '📊' },
  { to: '/day-close', label: 'Day Close', icon: '✓' },
  { to: '/settings', label: 'Settings', icon: '⚙' },
];

const waiterNav = [
  { to: '/waiter', label: 'My Orders', icon: '🧾' },
  { to: '/tables', label: 'Tables & QR', icon: '▦' },
];

export default function Layout() {
  const { user, logout } = useAuth();
  const { theme, setTheme } = useTheme();
  const navigate = useNavigate();
  const location = useLocation();
  const [menuOpen, setMenuOpen] = useState(false);
  const [alerts, setAlerts] = useState(0);
  const onLogout = () => { logout(); navigate('/login'); };
  const visibleNav = user?.role === 'waiter' ? waiterNav : nav;
  const current = visibleNav.find(n => n.to === location.pathname) || visibleNav[0];

  useEffect(() => { setMenuOpen(false); }, [location.pathname]);
  useEffect(() => {
    api.get('/notifications').then(r => setAlerts(Array.isArray(r.data) ? r.data.length : 0)).catch(() => {});
  }, [location.pathname]);

  return (
    <div className="app">
      {menuOpen && <div className="sidebar-overlay" onClick={() => setMenuOpen(false)} />}
      <aside className={'sidebar' + (menuOpen ? ' open' : '')}>
        <div className="brand">
          <div className="brand-mark">R</div>
          <div>
            <div className="brand-name">Restrosoft</div>
            <div className="brand-sub">by AIVENSYS</div>
          </div>
          <button className="sidebar-close" onClick={() => setMenuOpen(false)} aria-label="Close menu">✕</button>
        </div>
        <nav className="nav">
          {visibleNav.map((n) => (
            <NavLink key={n.to} to={n.to} end={n.to === '/'} className={({ isActive }) => 'nav-link' + (isActive ? ' active' : '')}>
              <span className="nav-icon">{n.icon}</span>
              <span>{n.label}</span>
              {n.to === '/inventory' && alerts > 0 && <span className="nav-alert" title={`${alerts} active alert(s)`}>{alerts}</span>}
            </NavLink>
          ))}
        </nav>
        <div className="sidebar-footer">
          <div className="user-box">
            <div className="user-avatar">{user?.name?.[0]?.toUpperCase() || 'U'}</div>
            <div className="user-meta">
              <div className="user-name">{user?.name}</div>
              <div className="user-role">{user?.role}</div>
            </div>
          </div>
          <button className="btn btn-ghost btn-sm" onClick={onLogout}>Sign out</button>
        </div>
      </aside>
      <main className="main">
        <div className="topbar">
          <div className="topbar-left">
            <button className="topbar-menu-btn" onClick={() => setMenuOpen(true)} aria-label="Open menu">☰</button>
            <div className="topbar-title"><strong>{current?.label || 'Dashboard'}</strong> <span className="topbar-brand">· Restrosoft by AIVENSYS</span></div>
          </div>
          <div className="topbar-right">
            {alerts > 0 && user?.role !== 'waiter' && <NavLink to="/inventory" className="alert-pill" title="Low stock / active alerts">{alerts} Alert{alerts > 1 ? 's' : ''}</NavLink>}
            <div className="theme-toggle">
              <button className={'theme-btn' + (theme === 'light' ? ' active' : '')} onClick={() => setTheme('light')}>☀ Light</button>
              <button className={'theme-btn' + (theme === 'dark' ? ' active' : '')} onClick={() => setTheme('dark')}>☾ Dark</button>
            </div>
          </div>
        </div>
        <Outlet />
      </main>
    </div>
  );
}
