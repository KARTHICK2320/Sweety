// This is the shared application layout with the sidebar and page content.
import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import { BookOpen, ChartNoAxesColumn, LogOut, Menu, X } from 'lucide-react';
import { useState } from 'react';
import ThemeToggle from '../components/ThemeToggle.jsx';
import { clearAuthSession, getStoredUser } from '../services/api.js';

export default function AppLayout() {
  const [menuOpen, setMenuOpen] = useState(false);
  const navigate = useNavigate();
  const user = getStoredUser();
  const userName = user?.name?.trim() || 'Sweety user';

  function handleLogout() {
    clearAuthSession();
    navigate('/login', { replace: true });
  }

  function closeNavigation() {
    setMenuOpen(false);
  }

  return (
    <div className="app-shell dashboard-shell">
      {menuOpen && <button className="sidebar-scrim" type="button" aria-label="Close navigation menu" onClick={closeNavigation} />}
      <aside className={`dashboard-sidebar${menuOpen ? ' is-open' : ''}`} aria-label="Sweety navigation">
        <NavLink className="brand sidebar-brand" to="/" aria-label="Sweety Readings home" onClick={closeNavigation}>
          <span className="brand-mark"><BookOpen size={20} aria-hidden="true" /></span>
          <span>Sweety</span>
        </NavLink>
        <button className="icon-button sidebar-close-button" type="button" aria-label="Close navigation menu" onClick={closeNavigation}><X size={21} /></button>
        <nav className="sidebar-navigation" aria-label="Main navigation">
          <NavLink to="/" end onClick={closeNavigation}><BookOpen size={18} aria-hidden="true" /> Readings</NavLink>
          <NavLink to="/reports" onClick={closeNavigation}><ChartNoAxesColumn size={18} aria-hidden="true" /> Reports</NavLink>
        </nav>
        <div className="sidebar-account">
          <div className="account-avatar" aria-hidden="true">{userName.charAt(0).toUpperCase()}</div>
          <div className="sidebar-user-name" title={userName}>{userName}</div>
          <button className="sidebar-logout" type="button" onClick={handleLogout}><LogOut size={17} aria-hidden="true" /><span>Logout</span></button>
        </div>
      </aside>

      <div className="dashboard-workspace">
        <header className="topbar">
          <button className="icon-button mobile-menu-button" type="button" aria-label={menuOpen ? 'Close navigation menu' : 'Open navigation menu'} aria-expanded={menuOpen} onClick={() => setMenuOpen(!menuOpen)}>{menuOpen ? <X size={22} /> : <Menu size={22} />}</button>
          <span className="topbar-title">Good morning, {userName}!</span>
          <ThemeToggle />
        </header>
        <main className="main-content"><Outlet /></main>
        <footer className="app-footer">Sweety · Blood glucose readings</footer>
      </div>
    </div>
  );
}
