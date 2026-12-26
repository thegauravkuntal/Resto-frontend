import { useEffect, useState } from 'react';
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';

const nav = [
  { to: '/', label: 'Dashboard', icon: '⌂' },
  { to: '/pos', label: 'POS Billing', icon: '₹' },
  { to: '/orders', label: 'Orders', icon: '🧾' },
  { to: '/kitchen', label: 'Kitchen / KOT', icon: '🍳' },
  { to: '/tables', label: 'Tables & QR', icon: '▦' },
  { to: '/menu', label: 'Food Menu', icon: '☰' },
  { to: '/customers', label: 'Customers', icon: '👤' },
  { to: '/inventory', label: 'Inventory', icon: '📦' },
  { to: '/reservations', label: 'Reservations', icon: '📅' },
  { to: '/online-orders', label: 'Online Orders', icon: '🌐' },
  { to: '/staff', label: 'Staff & Attendance', icon: '🪪' },
  { to: '/reports', label: 'Reports', icon: '📊' },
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
  const onLogout = () => { logout(); navigate('/login'); };
  const visibleNav = user?.role === 'waiter' ? waiterNav : nav;

  useEffect(() => { setMenuOpen(false); }, [location.pathname]);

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
          <button className="btn btn-ghost btn-sm" onClick={onLogout}>Logout</button>
        </div>
      </aside>
      <main className="main">
        <div className="topbar">
          <div className="topbar-left">
            <button className="topbar-menu-btn" onClick={() => setMenuOpen(true)} aria-label="Open menu">☰</button>
            <div className="topbar-title">{user?.role === 'waiter' ? <strong>Waiter Panel</strong> : <strong>Admin Dashboard</strong>} <span className="topbar-brand">· Restrosoft</span></div>
          </div>
          <div className="theme-toggle">
            <button className={'theme-btn' + (theme === 'light' ? ' active' : '')} onClick={() => setTheme('light')}>☀ Light</button>
            <button className={'theme-btn' + (theme === 'dark' ? ' active' : '')} onClick={() => setTheme('dark')}>☾ Dark</button>
          </div>
        </div>
        <Outlet />
      </main>
    </div>
  );
}
