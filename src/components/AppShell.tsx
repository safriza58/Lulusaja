import { useState, type ReactNode } from 'react';
import {
  Award,
  BarChart3,
  Bell,
  Bookmark,
  BookOpen,
  Bot,
  CalendarCheck,
  CheckCircle2,
  ClipboardList,
  Crown,
  Database,
  History,
  Home,
  LogOut,
  Menu,
  Moon,
  Newspaper,
  NotebookPen,
  Settings,
  Shield,
  Sun,
  Timer,
  Trophy,
  User,
  X,
} from 'lucide-react';
import type { AppView, NotificationEntry, UserProfileData } from '../types';
import type { PreviewPlanMode, ResolvedEntitlement } from '../lib/entitlements';

interface AppShellProps {
  activeView: AppView;
  onNavigate: (view: AppView) => void;
  profile: UserProfileData;
  entitlement?: ResolvedEntitlement;
  previewMode?: PreviewPlanMode;
  onExitPreviewMode?: () => void;
  darkMode: boolean;
  onToggleDark: () => void;
  notifications: NotificationEntry[];
  onMarkAllRead: () => void;
  onOpenAuth: () => void;
  onSignOut: () => void;
  mistakeDueCount?: number;
  children: ReactNode;
}

interface NavGroup {
  label: string;
  items: { id: AppView; label: string; icon: typeof Home; badge?: number }[];
}

const MOBILE_BOTTOM_NAV: { id: AppView; label: string; icon: typeof Home; matchViews: AppView[] }[] = [
  { id: 'dashboard', label: 'Beranda', icon: Home, matchViews: ['dashboard'] },
  {
    id: 'materials',
    label: 'Belajar',
    icon: BookOpen,
    matchViews: ['materials', 'practice', 'daily-challenge', 'mistakes', 'ai-tutor', 'question-bank', 'bookmarks'],
  },
  { id: 'cat', label: 'Tryout', icon: Timer, matchViews: ['cat', 'tryouts', 'review'] },
  { id: 'analytics', label: 'Statistik', icon: BarChart3, matchViews: ['analytics', 'history', 'leaderboard'] },
  { id: 'settings', label: 'Profil', icon: User, matchViews: ['settings', 'pricing', 'cpns-info', 'admin'] },
];

export function AppShell({
  activeView,
  onNavigate,
  profile,
  entitlement,
  previewMode = 'NONE',
  onExitPreviewMode,
  darkMode,
  onToggleDark,
  notifications,
  onMarkAllRead,
  onOpenAuth,
  onSignOut,
  mistakeDueCount = 0,
  children,
}: AppShellProps) {
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const unreadCount = notifications.filter((n) => !n.read).length;

  const isOwnerActive = Boolean(entitlement?.isSuperAdmin);
  const hideUpgradeNav = isOwnerActive && previewMode === 'NONE';

  const canAccessAdmin =
    isOwnerActive ||
    profile.role === 'admin' ||
    profile.role === 'super_admin' ||
    profile.role === 'content_editor';

  const navGroups: NavGroup[] = [
    {
      label: 'Belajar',
      items: [
        { id: 'dashboard', label: 'Beranda', icon: Home },
        { id: 'daily-challenge', label: 'Tantangan Harian', icon: CalendarCheck },
        { id: 'materials', label: 'Materi Belajar', icon: BookOpen },
        { id: 'mistakes', label: 'Buku Kesalahan', icon: NotebookPen, badge: mistakeDueCount > 0 ? mistakeDueCount : undefined },
        { id: 'ai-tutor', label: 'AI Tutor', icon: Bot },
      ],
    },
    {
      label: 'Latihan & Ujian',
      items: [
        { id: 'practice', label: 'Latihan Soal', icon: CheckCircle2 },
        { id: 'cat', label: 'Simulasi CAT', icon: Timer },
        { id: 'tryouts', label: 'Tryout Nasional', icon: Award },
        { id: 'question-bank', label: 'Bank Soal', icon: Database },
        { id: 'review', label: 'Pembahasan', icon: ClipboardList },
      ],
    },
    {
      label: 'Evaluasi & Info',
      items: [
        { id: 'analytics', label: 'Statistik Belajar', icon: BarChart3 },
        { id: 'history', label: 'Riwayat Ujian', icon: History },
        { id: 'leaderboard', label: 'Peringkat', icon: Trophy },
        { id: 'bookmarks', label: 'Soal Tersimpan', icon: Bookmark },
        { id: 'cpns-info', label: 'Info CPNS Terbaru', icon: Newspaper },
      ],
    },
    {
      label: 'Akun',
      items: [
        ...(!hideUpgradeNav
          ? [{ id: 'pricing' as AppView, label: 'Paket Premium', icon: Crown }]
          : []),
        { id: 'settings', label: 'Pengaturan', icon: Settings },
      ],
    },
  ];

  const allItems = navGroups.flatMap((g) => g.items);
  const currentLabel =
    activeView === 'admin'
      ? 'Panel Administrator'
      : allItems.find((n) => n.id === activeView)?.label || 'Beranda';

  function handleSelect(id: AppView) {
    onNavigate(id);
    setDrawerOpen(false);
    setNotifOpen(false);
  }

  return (
    <div className="min-h-screen flex bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:w-64 lg:flex-col lg:fixed lg:inset-y-0 border-r border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 z-30">
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-100 dark:border-slate-800">
          <button
            type="button"
            onClick={() => onNavigate('landing')}
            className="flex items-center gap-2.5 text-lg font-bold tracking-tight text-navy-900 dark:text-white whitespace-nowrap shrink-0"
          >
            <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-navy-900 dark:bg-blue-600 text-white text-sm font-extrabold">
              LA
            </span>
            <span>LulusAja</span>
          </button>
        </div>

        <nav aria-label="Menu utama siswa" className="flex-1 overflow-y-auto px-3 py-3 space-y-4">
          {navGroups.map((group) => (
            <div key={group.label}>
              <p className="px-3 mb-1.5 text-[11px] font-semibold text-slate-400 dark:text-slate-500 tracking-wide">
                {group.label}
              </p>
              <div className="space-y-0.5">
                {group.items.map((item) => {
                  const Icon = item.icon;
                  const active = activeView === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => handleSelect(item.id)}
                      className={`w-full flex items-center justify-between gap-2 rounded-lg px-3 py-1.5 text-sm font-medium transition-colors whitespace-nowrap ${
                        active
                          ? 'bg-blue-700 text-white'
                          : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-navy-900 dark:hover:text-white'
                      }`}
                    >
                      <span className="flex items-center gap-2.5 min-w-0">
                        <Icon className="h-4 w-4 shrink-0" />
                        <span className="truncate">{item.label}</span>
                      </span>
                      {item.badge !== undefined && (
                        <span
                          className={`text-[11px] font-mono tabular-nums font-semibold ${
                            active ? 'text-white/90' : 'text-amber-700 dark:text-amber-400'
                          }`}
                        >
                          {item.badge}
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          ))}

          {canAccessAdmin && (
            <div className="pt-3 border-t border-slate-100 dark:border-slate-800">
              <p className="px-3 mb-1.5 text-[11px] font-semibold text-slate-400 dark:text-slate-500 tracking-wide">
                Manajemen
              </p>
              <button
                type="button"
                onClick={() => handleSelect('admin')}
                className={`w-full flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium transition-colors whitespace-nowrap ${
                  activeView === 'admin'
                    ? 'bg-navy-900 dark:bg-emerald-700 text-white'
                    : 'text-emerald-700 dark:text-emerald-400 hover:bg-emerald-50 dark:hover:bg-emerald-950/40'
                }`}
              >
                <Shield className="h-4 w-4 shrink-0" />
                <span>Panel Admin</span>
              </button>
            </div>
          )}
        </nav>

        <div className="border-t border-slate-100 dark:border-slate-800 p-4">
          <div className="flex items-center gap-3 mb-3">
            <img
              src={profile.photoURL || '/src/assets/images/avatar_student_profile_1798213372119.webp'}
              alt={`Foto profil ${profile.displayName}`}
              referrerPolicy="no-referrer"
              className="h-9 w-9 rounded-full object-cover border border-slate-200 dark:border-slate-700 shrink-0"
            />
            <div className="min-w-0">
              <p className="text-sm font-semibold text-navy-900 dark:text-white truncate">
                {profile.displayName}
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                {profile.isGuest ? 'Mode Belajar Tamu' : profile.role.replace('_', ' ')}
              </p>
            </div>
          </div>
          {profile.isGuest ? (
            <button
              type="button"
              onClick={onOpenAuth}
              className="w-full rounded-lg bg-blue-700 hover:bg-blue-800 px-3 py-2 text-xs font-semibold text-white transition-colors"
            >
              Masuk dengan Google
            </button>
          ) : (
            <button
              type="button"
              onClick={onSignOut}
              className="w-full flex items-center justify-center gap-2 rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 px-3 py-2 text-xs font-medium text-slate-700 dark:text-slate-300 transition-colors"
            >
              <LogOut className="h-3.5 w-3.5" />
              Keluar
            </button>
          )}
        </div>
      </aside>

      {/* Mobile Drawer */}
      {drawerOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-slate-950/60"
            onClick={() => setDrawerOpen(false)}
          />
          <aside className="relative w-72 max-w-[85vw] bg-white dark:bg-slate-900 flex flex-col h-full shadow-xl">
            <div className="flex items-center justify-between px-5 py-4 border-b border-slate-100 dark:border-slate-800">
              <span className="font-bold text-lg text-navy-900 dark:text-white">LulusAja</span>
              <button
                type="button"
                aria-label="Tutup navigasi"
                onClick={() => setDrawerOpen(false)}
                className="p-2 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <nav className="flex-1 overflow-y-auto px-3 py-3 space-y-4">
              {navGroups.map((group) => (
                <div key={group.label}>
                  <p className="px-3 mb-1 text-[11px] font-semibold text-slate-400 dark:text-slate-500">
                    {group.label}
                  </p>
                  <div className="space-y-0.5">
                    {group.items.map((item) => {
                      const Icon = item.icon;
                      const active = activeView === item.id;
                      return (
                        <button
                          key={item.id}
                          type="button"
                          onClick={() => handleSelect(item.id)}
                          className={`w-full flex items-center justify-between gap-3 rounded-lg px-3 py-2.5 text-sm font-medium ${
                            active
                              ? 'bg-blue-700 text-white'
                              : 'text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                          }`}
                        >
                          <span className="flex items-center gap-3">
                            <Icon className="h-4 w-4 shrink-0" />
                            <span>{item.label}</span>
                          </span>
                          {item.badge !== undefined && (
                            <span className={`text-xs font-mono tabular-nums ${active ? 'text-white' : 'text-amber-600'}`}>
                              {item.badge}
                            </span>
                          )}
                        </button>
                      );
                    })}
                  </div>
                </div>
              ))}
              {canAccessAdmin && (
                <button
                  type="button"
                  onClick={() => handleSelect('admin')}
                  className="w-full flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium text-emerald-700 dark:text-emerald-400"
                >
                  <Shield className="h-4 w-4 shrink-0" />
                  <span>Panel Admin</span>
                </button>
              )}
            </nav>
          </aside>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col lg:pl-64 min-w-0">
        <header className="sticky top-0 z-20 flex items-center justify-between gap-4 border-b border-slate-200 dark:border-slate-800 bg-white/95 dark:bg-slate-900/95 backdrop-blur px-4 sm:px-6 h-14">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              aria-label="Buka navigasi lengkap"
              onClick={() => setDrawerOpen(true)}
              className="lg:hidden rounded-lg p-2 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div className="flex items-center gap-2 text-sm min-w-0">
              <span className="hidden sm:inline text-slate-400 whitespace-nowrap">LulusAja</span>
              <span className="hidden sm:inline text-slate-300 dark:text-slate-700">/</span>
              <span className="font-semibold text-navy-900 dark:text-white truncate">
                {currentLabel}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0 relative">
            {canAccessAdmin && (
              <button
                type="button"
                onClick={() => handleSelect(activeView === 'admin' ? 'dashboard' : 'admin')}
                className="rounded-lg bg-navy-900 dark:bg-emerald-700 hover:bg-blue-900 dark:hover:bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white whitespace-nowrap transition-colors mr-1"
              >
                {activeView === 'admin' ? 'Mode Peserta' : 'Kembali ke Admin'}
              </button>
            )}
            <button
              type="button"
              onClick={onToggleDark}
              aria-label={darkMode ? 'Aktifkan mode terang' : 'Aktifkan mode gelap'}
              className="rounded-lg p-2 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
            >
              {darkMode ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </button>

            <button
              type="button"
              onClick={() => setNotifOpen((v) => !v)}
              aria-label="Buka pusat notifikasi"
              className="relative rounded-lg p-2 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
            >
              <Bell className="h-4 w-4" />
              {unreadCount > 0 && (
                <span className="absolute right-0.5 top-0.5 inline-flex h-4 min-w-[16px] items-center justify-center rounded-full bg-red-600 px-1 text-[10px] font-bold text-white leading-none ring-2 ring-white dark:ring-slate-900">
                  {unreadCount > 9 ? '9+' : unreadCount}
                </span>
              )}
            </button>

            {notifOpen && (
              <div className="absolute right-0 top-11 w-80 max-w-[90vw] rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-lg p-4 z-40">
                <div className="flex items-center justify-between mb-3">
                  <h3 className="text-sm font-bold text-navy-900 dark:text-white">
                    Notifikasi ({unreadCount})
                  </h3>
                  <button
                    type="button"
                    onClick={onMarkAllRead}
                    className="text-xs font-medium text-blue-700 dark:text-blue-400 hover:underline"
                  >
                    Tandai dibaca
                  </button>
                </div>
                <div className="divide-y divide-slate-100 dark:divide-slate-800 max-h-64 overflow-y-auto">
                  {notifications.length === 0 ? (
                    <p className="text-xs text-slate-500 py-4 text-center">Belum ada notifikasi.</p>
                  ) : (
                    notifications.map((n) => (
                      <button
                        key={n.id}
                        type="button"
                        onClick={() => {
                          if (n.targetView) handleSelect(n.targetView);
                          else setNotifOpen(false);
                        }}
                        className="w-full text-left py-2.5 text-xs hover:bg-slate-50 dark:hover:bg-slate-800/50 rounded-md px-1 transition-colors"
                      >
                        <p className={`font-semibold ${n.read ? 'text-slate-500' : 'text-navy-900 dark:text-white'}`}>
                          {n.title}
                        </p>
                        <p className="text-slate-600 dark:text-slate-400 mt-0.5 leading-relaxed">{n.message}</p>
                      </button>
                    ))
                  )}
                </div>
              </div>
            )}
          </div>
        </header>

        {entitlement?.isPreviewMode && (
          <div className="bg-amber-500/15 border-b border-amber-400/40 px-4 sm:px-6 py-2.5 flex flex-wrap items-center justify-between gap-3 text-xs">
            <p className="font-semibold text-amber-900 dark:text-amber-200">
              Mode Pratinjau Paket Aktif: <strong>{previewMode}</strong> — Peran asli Super Administrator dan Owner Lifetime tetap terlindungi.
            </p>
            {onExitPreviewMode && (
              <button
                type="button"
                onClick={onExitPreviewMode}
                className="rounded-lg bg-amber-600 hover:bg-amber-700 px-3 py-1.5 text-xs font-semibold text-white whitespace-nowrap"
              >
                Kembali ke Akses Penuh Owner
              </button>
            )}
          </div>
        )}

        <main className="flex-1 mx-auto w-full max-w-6xl px-4 sm:px-6 py-6 sm:py-8 pb-24 lg:pb-10">
          {children}
        </main>

        {/* Mobile Bottom Navigation (5 primary destinations, compact height <= 15% sticky cap) */}
        <nav
          aria-label="Navigasi bawah seluler"
          className="lg:hidden fixed bottom-0 inset-x-0 z-30 h-[60px] border-t border-slate-200 dark:border-slate-800 bg-white/95 dark:bg-slate-900/95 backdrop-blur grid grid-cols-5"
        >
          {MOBILE_BOTTOM_NAV.map((item) => {
            const Icon = item.icon;
            const active = item.matchViews.includes(activeView);
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleSelect(item.id)}
                className={`flex flex-col items-center justify-center gap-0.5 text-[11px] font-medium transition-colors whitespace-nowrap ${
                  active
                    ? 'text-blue-700 dark:text-blue-400 font-semibold'
                    : 'text-slate-500 dark:text-slate-400'
                }`}
              >
                <Icon className="h-5 w-5" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>
      </div>
    </div>
  );
}
