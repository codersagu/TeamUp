import { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import {
  Bell,
  CalendarDays,
  Compass,
  LayoutDashboard,
  LogOut,
  Menu,
  MessageSquare,
  ShieldCheck,
  Users,
  UserCircle2,
  X,
  Handshake,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useSocket } from '../context/SocketContext';
import { formatRelativeTime } from '../utils/helpers';

export function Navbar() {
  const { user, logout } = useAuth();
  const { notifications, unreadCount, markAsRead, markAllAsRead } = useSocket();
  const [notifOpen, setNotifOpen] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const navigate = useNavigate();

  const navLinkClass = ({ isActive }: { isActive: boolean }) =>
    `inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-sm font-medium transition ${
      isActive
        ? 'bg-sky-50 text-[#0f4c81]'
        : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
    }`;

  const handleLogout = () => {
    logout();
    setMobileOpen(false);
    navigate('/');
  };

  return (
    <header className="sticky top-0 z-40 border-b border-slate-200 bg-white/95 backdrop-blur-md">
      <div className="teamup-container flex h-16 items-center justify-between gap-4">
        <Link to="/" className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-[#0f4c81] to-teal-600 text-white shadow-sm">
            <Handshake className="h-5 w-5" />
          </div>
          <div>
            <span className="block text-lg font-extrabold tracking-tight text-slate-900">
              TeamUp
            </span>
            <span className="hidden text-[10px] font-semibold uppercase tracking-wider text-teal-700 sm:block">
              SDG 4 • Student Collaboration
            </span>
          </div>
        </Link>

        <nav className="hidden items-center gap-1 md:flex" aria-label="Primary navigation">
          <NavLink to="/events" className={navLinkClass}>
            <CalendarDays className="h-4 w-4" />
            Events
          </NavLink>
          <NavLink to="/teams" className={navLinkClass}>
            <Users className="h-4 w-4" />
            Teams & Vacancies
          </NavLink>
          {user && (
            <>
              <NavLink to="/teammates" className={navLinkClass}>
                <Compass className="h-4 w-4" />
                Find Teammates
              </NavLink>
              <NavLink to="/community" className={navLinkClass}>
                Campus
              </NavLink>
              <NavLink to="/dashboard" className={navLinkClass}>
                <LayoutDashboard className="h-4 w-4" />
                Dashboard
              </NavLink>
              <NavLink to="/messages" className={navLinkClass}>
                <MessageSquare className="h-4 w-4" />
                Chat
              </NavLink>
              {(user.role === 'college_admin' || user.role === 'platform_admin') && (
                <NavLink to="/admin" className={navLinkClass}>
                  <ShieldCheck className="h-4 w-4" />
                  Admin
                </NavLink>
              )}
            </>
          )}
        </nav>

        <div className="flex items-center gap-2">
          {user ? (
            <>
              <div className="relative">
                <button
                  type="button"
                  onClick={() => setNotifOpen((prev) => !prev)}
                  className="relative rounded-xl border border-slate-200 p-2 text-slate-600 transition hover:bg-slate-100"
                  aria-label="Notifications"
                >
                  <Bell className="h-5 w-5" />
                  {unreadCount > 0 && (
                    <span className="absolute -right-1 -top-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-rose-600 px-1 text-[11px] font-bold text-white">
                      {unreadCount > 9 ? '9+' : unreadCount}
                    </span>
                  )}
                </button>

                {notifOpen && (
                  <div className="absolute right-0 mt-2 w-80 rounded-2xl border border-slate-200 bg-white p-3 shadow-xl">
                    <div className="mb-2 flex items-center justify-between border-b border-slate-100 pb-2">
                      <span className="text-sm font-bold text-slate-900">Notifications</span>
                      {unreadCount > 0 && (
                        <button
                          type="button"
                          onClick={markAllAsRead}
                          className="text-xs font-medium text-[#0f4c81] hover:underline"
                        >
                          Mark all read
                        </button>
                      )}
                    </div>
                    <div className="max-h-72 space-y-2 overflow-y-auto">
                      {notifications.length === 0 ? (
                        <p className="py-4 text-center text-xs text-slate-500">
                          No notifications yet.
                        </p>
                      ) : (
                        notifications.slice(0, 8).map((n) => (
                          <button
                            key={n.notificationId}
                            type="button"
                            onClick={() => {
                              markAsRead(n.notificationId);
                              setNotifOpen(false);
                              if (n.link) navigate(n.link);
                            }}
                            className={`w-full rounded-xl p-2.5 text-left transition ${
                              n.isRead
                                ? 'bg-slate-50 text-slate-600 hover:bg-slate-100'
                                : 'border border-sky-200 bg-sky-50/70 text-slate-900 hover:bg-sky-50'
                            }`}
                          >
                            <div className="flex items-start justify-between gap-2">
                              <span className="text-xs font-semibold">{n.title}</span>
                              <span className="shrink-0 text-[10px] text-slate-400">
                                {formatRelativeTime(n.createdAt)}
                              </span>
                            </div>
                            <p className="mt-0.5 text-xs text-slate-600">{n.body}</p>
                          </button>
                        ))
                      )}
                    </div>
                  </div>
                )}
              </div>

              <Link
                to="/profile"
                className="hidden items-center gap-2 rounded-xl border border-slate-200 px-3 py-1.5 text-sm font-medium text-slate-700 transition hover:bg-slate-50 sm:inline-flex"
              >
                <UserCircle2 className="h-4 w-4 text-[#0f4c81]" />
                <span className="max-w-[120px] truncate">{user.name.split(' ')[0]}</span>
              </Link>

              <button
                type="button"
                onClick={handleLogout}
                className="hidden rounded-xl p-2 text-slate-500 transition hover:bg-rose-50 hover:text-rose-600 sm:inline-flex"
                title="Sign out"
                aria-label="Sign out"
              >
                <LogOut className="h-4 w-4" />
              </button>
            </>
          ) : (
            <div className="flex items-center gap-2">
              <Link
                to="/auth"
                className="rounded-xl px-3.5 py-2 text-sm font-semibold text-slate-700 transition hover:bg-slate-100"
              >
                Sign In
              </Link>
              <Link
                to="/auth?mode=register"
                className="rounded-xl bg-[#0f4c81] px-4 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-[#0b3a63]"
              >
                Join TeamUp
              </Link>
            </div>
          )}

          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            className="rounded-lg p-2 text-slate-600 hover:bg-slate-100 md:hidden"
            aria-label="Toggle menu"
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {mobileOpen && (
        <div className="border-t border-slate-200 bg-white px-4 py-3 md:hidden">
          <div className="flex flex-col gap-1">
            <NavLink to="/events" className={navLinkClass} onClick={() => setMobileOpen(false)}>
              Events
            </NavLink>
            <NavLink to="/teams" className={navLinkClass} onClick={() => setMobileOpen(false)}>
              Teams & Vacancies
            </NavLink>
            {user && (
              <>
                <NavLink
                  to="/teammates"
                  className={navLinkClass}
                  onClick={() => setMobileOpen(false)}
                >
                  Find Teammates
                </NavLink>
                <NavLink
                  to="/community"
                  className={navLinkClass}
                  onClick={() => setMobileOpen(false)}
                >
                  Campus Community
                </NavLink>
                <NavLink
                  to="/dashboard"
                  className={navLinkClass}
                  onClick={() => setMobileOpen(false)}
                >
                  Dashboard
                </NavLink>
                <NavLink
                  to="/messages"
                  className={navLinkClass}
                  onClick={() => setMobileOpen(false)}
                >
                  Messages
                </NavLink>
                <NavLink
                  to="/profile"
                  className={navLinkClass}
                  onClick={() => setMobileOpen(false)}
                >
                  My Profile
                </NavLink>
                {(user.role === 'college_admin' || user.role === 'platform_admin') && (
                  <NavLink
                    to="/admin"
                    className={navLinkClass}
                    onClick={() => setMobileOpen(false)}
                  >
                    Admin Panel
                  </NavLink>
                )}
                <button
                  type="button"
                  onClick={handleLogout}
                  className="mt-1 rounded-lg px-3 py-2 text-left text-sm font-medium text-rose-600 hover:bg-rose-50"
                >
                  Sign Out
                </button>
              </>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
