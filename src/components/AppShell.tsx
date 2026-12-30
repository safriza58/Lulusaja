import { useState, type ReactNode } from 'react';
import {
  Award,
  BarChart3,
  Bell,
  Bookmark,
  BookOpen,
  Brain,
  CalendarCheck,
  CalendarDays,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  ClipboardList,
  Compass,
  Crown,
  Database,
  Gamepad2,
  History,
  Home,
  Landmark,
  Layers,
  Library,
  LogIn,
  LogOut,
  Menu,
  Moon,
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
import { BrandLogo } from './BrandLogo';

interface AppShellProps {
  activeView: AppView;
  onNavigate: (view: AppView) => void;
  activeSettingsTab?: 'profile' | 'preferences';
  onOpenSettingsTab?: (tab: 'profile' | 'preferences') => void;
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
  focusMode?: boolean;
  onExitFocusMode?: () => void;
  children: ReactNode;
}

interface NavItem {
  id: AppView;
  key: string;
  label: string;
  icon: typeof Home;
  badge?: string | number;
  settingsTab?: 'profile' | 'preferences';
}

const MOBILE_BOTTOM_NAV: { id: AppView; label: string; icon: typeof Home; matchViews: AppView[] }[] = [
  { id: 'dashboard', label: 'Dashboard', icon: Home, matchViews: ['dashboard'] },
  {
    id: 'practice',
    label: 'Latihan',
    icon: CheckCircle2,
    matchViews: ['materials', 'practice', 'smart-learning', 'calendar', 'flashcards', 'games', 'library', 'daily-challenge', 'mistakes', 'question-bank', 'bookmarks'],
  },
  { id: 'cat', label: 'CAT', icon: Timer, matchViews: ['cat', 'tryouts', 'review'] },
  { id: 'intelligence-test', label: 'Kognitif', icon: Brain, matchViews: ['intelligence-test'] },
  { id: 'analytics', label: 'Nilai', icon: BarChart3, matchViews: ['analytics', 'history', 'leaderboard', 'settings', 'pricing', 'cpns-info', 'admin'] },
];

export function getUserInitials(name: string): string {
  const parts = (name || 'Peserta')
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (parts.length === 0) return 'PS';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export function AppShell({
  activeView,
  onNavigate,
  activeSettingsTab = 'profile',
  onOpenSettingsTab,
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
  focusMode = false,
  onExitFocusMode,
  children,
}: AppShellProps) {
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);

  const collapsibleViews: AppView[] = [
    'smart-learning',
    'calendar',
    'daily-challenge',
    'flashcards',
    'games',
    'library',
    'tryouts',
    'question-bank',
    'review',
    'bookmarks',
    'cpns-info',
    'pricing',
  ];
  const [moreToolsOpen, setMoreToolsOpen] = useState(() => collapsibleViews.includes(activeView));
  const unreadCount = notifications.filter((n) => !n.read).length;

  const isOwnerActive = Boolean(entitlement?.isSuperAdmin);
  const hideUpgradeNav = isOwnerActive && previewMode === 'NONE';
  const canAccessAdmin =
    isOwnerActive ||
    profile.role === 'admin' ||
    profile.role === 'super_admin' ||
    profile.role === 'content_editor';

  // Exact 4 sidebar groups: UTAMA, PERKEMBANGAN, FITUR LAINNYA, AKUN
  const utamaMenu: NavItem[] = [
    { id: 'dashboard', key: 'dashboard', label: 'Dashboard', icon: Home },
    { id: 'materials', key: 'materials', label: 'Materi Pembelajaran', icon: BookOpen },
    { id: 'practice', key: 'practice', label: 'Latihan Soal', icon: CheckCircle2 },
    { id: 'cat', key: 'cat', label: 'Simulasi CAT', icon: Timer },
  ];

  const perkembanganMenu: NavItem[] = [
    { id: 'analytics', key: 'analytics', label: 'Analisis Nilai', icon: BarChart3 },
    {
      id: 'mistakes',
      key: 'mistakes',
      label: 'Buku Kesalahan',
      icon: NotebookPen,
      badge: mistakeDueCount > 0 ? mistakeDueCount : undefined,
    },
    { id: 'history', key: 'history', label: 'Riwayat Belajar', icon: History },
    { id: 'leaderboard', key: 'leaderboard', label: 'Ranking Peserta', icon: Trophy },
  ];

  const fiturLainnyaPrimary: NavItem[] = [
    { id: 'intelligence-test', key: 'intelligence-test', label: 'Intelligence Test', icon: Brain },
    { id: 'cpns-info', key: 'cpns-info', label: 'Link Resmi CPNS', icon: Landmark },
  ];

  const fiturLainnyaMore: NavItem[] = [
    { id: 'smart-learning', key: 'smart-learning', label: 'Smart Learning', icon: Compass },
    { id: 'calendar', key: 'calendar', label: 'Jadwal Belajar', icon: CalendarDays },
    { id: 'daily-challenge', key: 'daily-challenge', label: 'Tantangan Harian', icon: CalendarCheck },
    { id: 'flashcards', key: 'flashcards', label: 'Flashcard Pintar', icon: Layers },
    { id: 'games', key: 'games', label: 'Game Edukasi', icon: Gamepad2 },
    { id: 'library', key: 'library', label: 'Perpustakaan Digital', icon: Library },
    { id: 'tryouts', key: 'tryouts', label: 'Tryout Nasional', icon: Award },
    { id: 'question-bank', key: 'question-bank', label: 'Bank Soal', icon: Database },
    { id: 'review', key: 'review', label: 'Pembahasan', icon: ClipboardList },
    { id: 'bookmarks', key: 'bookmarks', label: 'Soal Tersimpan', icon: Bookmark },
    ...(!hideUpgradeNav
      ? [{ id: 'pricing' as AppView, key: 'pricing', label: 'Paket Premium', icon: Crown }]
      : []),
  ];

  const akunMenu: NavItem[] = [
    { id: 'settings', key: 'profile', label: 'Profil Saya', icon: User, settingsTab: 'profile' },
    { id: 'settings', key: 'settings', label: 'Pengaturan', icon: Settings, settingsTab: 'preferences' },
  ];

  const allItems = [
    ...utamaMenu,
    ...perkembanganMenu,
    ...fiturLainnyaPrimary,
    ...fiturLainnyaMore,
    ...akunMenu,
  ];

  const currentLabel =
    activeView === 'admin'
      ? 'Panel Administrator'
      : activeView === 'settings'
        ? activeSettingsTab === 'preferences'
          ? 'Pengaturan'
          : 'Profil Saya'
        : allItems.find((n) => n.id === activeView)?.label || 'Dashboard';

  function isItemActive(item: NavItem): boolean {
    if (item.id === 'settings' && item.settingsTab) {
      return activeView === 'settings' && activeSettingsTab === item.settingsTab;
    }
    return activeView === item.id;
  }

  function handleSelectItem(item: NavItem) {
    if (item.id === 'settings' && item.settingsTab && onOpenSettingsTab) {
      onOpenSettingsTab(item.settingsTab);
    } else {
      onNavigate(item.id);
    }
    setDrawerOpen(false);
    setNotifOpen(false);
  }

  function handleNavigateView(view: AppView) {
    onNavigate(view);
    setDrawerOpen(false);
    setNotifOpen(false);
  }

  const initials = getUserInitials(profile.displayName);

  const renderNavButton = (item: NavItem, compact = false) => {
    const Icon = item.icon;
    const active = isItemActive(item);
    return (
      <button
        key={item.key}
        type="button"
        onClick={() => handleSelectItem(item)}
        className={`w-full flex items-center justify-between gap-2.5 rounded-[10px] px-3 ${
          compact ? 'py-1.5 text-[13px]' : 'py-2 text-[14px]'
        } transition-all whitespace-nowrap ${
          active
            ? 'bg-[#F0FDFA] text-[#0F766E] font-semibold ring-1 ring-[#0F766E]/20 shadow-[0_1px_2px_rgba(15,118,110,0.06)] dark:bg-[#14B8A6]/15 dark:text-[#2DD4BF] dark:ring-[#2DD4BF]/25'
            : 'font-medium text-[#334155] dark:text-[#CBD5E1] hover:bg-[#F1F5F9] dark:hover:bg-[#1E293B] hover:text-[#0F172A] dark:hover:text-[#F8FAFC]'
        }`}
      >
        <span className="flex items-center gap-2.5 min-w-0">
          <Icon
            className={`shrink-0 ${compact ? 'h-3.5 w-3.5' : 'h-4 w-4'} ${
              active ? 'text-[#0F766E] dark:text-[#2DD4BF]' : 'text-[#64748B] dark:text-[#94A3B8]'
            }`}
          />
          <span className="truncate">{item.label}</span>
        </span>
        {item.badge !== undefined && (
          <span
            className={`text-[11px] font-mono tabular-nums font-semibold ${
              active ? 'text-[#0F766E] dark:text-[#2DD4BF]' : 'text-[#B45309] dark:text-[#FBBF24]'
            }`}
          >
            {item.badge}
          </span>
        )}
      </button>
    );
  };

  const renderNavContent = () => (
    <div className="space-y-5">
      <div>
        <p className="px-3 mb-1.5 text-[11px] font-bold tracking-[0.07em] text-[#475569] dark:text-[#94A3B8]">
          UTAMA
        </p>
        <div className="space-y-0.5">{utamaMenu.map((item) => renderNavButton(item))}</div>
      </div>

      <div>
        <p className="px-3 mb-1.5 text-[11px] font-bold tracking-[0.07em] text-[#475569] dark:text-[#94A3B8]">
          PERKEMBANGAN
        </p>
        <div className="space-y-0.5">{perkembanganMenu.map((item) => renderNavButton(item))}</div>
      </div>

      <div>
        <p className="px-3 mb-1.5 text-[11px] font-bold tracking-[0.07em] text-[#475569] dark:text-[#94A3B8]">
          FITUR LAINNYA
        </p>
        <div className="space-y-0.5">
          {fiturLainnyaPrimary.map((item) => renderNavButton(item))}
          <button
            type="button"
            aria-expanded={moreToolsOpen}
            onClick={() => setMoreToolsOpen((v) => !v)}
            className="w-full flex items-center justify-between gap-2 rounded-[10px] px-3 py-2 text-[13px] font-medium text-[#334155] dark:text-[#CBD5E1] hover:bg-[#F1F5F9] dark:hover:bg-[#1E293B] hover:text-[#0F172A] dark:hover:text-[#F8FAFC] transition-colors"
          >
            <span>Alat Belajar Lainnya</span>
            {moreToolsOpen ? (
              <ChevronUp className="h-3.5 w-3.5 shrink-0" />
            ) : (
              <ChevronDown className="h-3.5 w-3.5 shrink-0" />
            )}
          </button>
          {moreToolsOpen && (
            <div className="mt-0.5 pl-1 space-y-0.5">
              {fiturLainnyaMore.map((item) => renderNavButton(item, true))}
            </div>
          )}
        </div>
      </div>

      <div className="pt-3 border-t border-[#E2E8F0] dark:border-[#273244]">
        <p className="px-3 mb-1.5 text-[11px] font-bold tracking-[0.07em] text-[#475569] dark:text-[#94A3B8]">
          AKUN
        </p>
        <div className="space-y-0.5">
          {akunMenu.map((item) => renderNavButton(item))}
          {canAccessAdmin && (
            <button
              type="button"
              onClick={() => handleNavigateView('admin')}
              className={`w-full flex items-center gap-2.5 rounded-[10px] px-3 py-2 text-[14px] font-medium transition-colors whitespace-nowrap ${
                activeView === 'admin'
                  ? 'bg-[#F0FDFA] text-[#0F766E] dark:bg-[#2DD4BF]/15 dark:text-[#2DD4BF]'
                  : 'text-[#0F172A] dark:text-[#F8FAFC] hover:bg-[#F1F5F9] dark:hover:bg-[#1E293B]'
              }`}
            >
              <Shield className="h-4 w-4 shrink-0" />
              <span>Panel Admin</span>
            </button>
          )}
          {profile.isGuest ? (
            <button
              type="button"
              onClick={() => {
                setDrawerOpen(false);
                onOpenAuth();
              }}
              className="w-full flex items-center gap-2.5 rounded-[10px] px-3 py-2 text-[14px] font-medium text-[#0F766E] dark:text-[#2DD4BF] hover:bg-[#F0FDFA] dark:hover:bg-[#2DD4BF]/15 transition-colors whitespace-nowrap"
            >
              <LogIn className="h-4 w-4 shrink-0" />
              <span>Masuk dengan Akun</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={() => {
                setDrawerOpen(false);
                onSignOut();
              }}
              className="w-full flex items-center gap-2.5 rounded-[10px] px-3 py-2 text-[14px] font-medium text-[#475569] dark:text-[#94A3B8] hover:bg-[#DC2626]/8 hover:text-[#DC2626] dark:hover:text-[#FCA5A5] transition-colors whitespace-nowrap"
            >
              <LogOut className="h-4 w-4 shrink-0" />
              <span>Keluar</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex bg-[#F8FAFC] dark:bg-[#0B1120] text-[#0F172A] dark:text-[#F8FAFC] transition-colors">
      {/* Desktop Sidebar (248px) */}
      {!focusMode && (
        <aside className="hidden lg:flex lg:w-[248px] lg:flex-col lg:fixed lg:inset-y-0 border-r border-[#E2E8F0] dark:border-[#273244] bg-[#FFFFFF] dark:bg-[#111827] z-30">
          <div className="flex items-center px-5 h-16 border-b border-[#E2E8F0] dark:border-[#273244]">
            <button
              type="button"
              onClick={() => handleNavigateView('landing')}
              className="focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F766E] rounded-lg"
            >
              <BrandLogo size="sm" />
            </button>
          </div>

          <nav aria-label="Menu utama peserta" className="flex-1 overflow-y-auto px-3 py-4">
            {renderNavContent()}
          </nav>

          <div className="border-t border-[#E2E8F0] dark:border-[#273244] p-3">
            <div className="flex items-center gap-3 rounded-[12px] border border-[#E2E8F0]/80 dark:border-[#273244] bg-[#F8FAFC]/80 dark:bg-[#0B1120]/60 px-3 py-2.5">
              <div
                aria-hidden="true"
                className="h-9 w-9 rounded-full bg-[#F0FDFA] dark:bg-[#2DD4BF]/15 text-[#0F766E] dark:text-[#2DD4BF] ring-1 ring-[#0F766E]/20 dark:ring-[#2DD4BF]/25 flex items-center justify-center text-[12px] font-bold tracking-wide shrink-0"
              >
                {initials}
              </div>
              <div className="min-w-0">
                <p className="text-[13px] font-semibold text-[#0F172A] dark:text-[#F8FAFC] truncate">
                  {profile.displayName}
                </p>
                <p className="text-[11px] font-medium text-[#64748B] dark:text-[#94A3B8] truncate">
                  {profile.isGuest ? 'Mode Belajar Tamu' : profile.role.replace(/_/g, ' ')}
                </p>
              </div>
            </div>
          </div>
        </aside>
      )}

      {/* Mobile Drawer */}
      {!focusMode && drawerOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-[#0B1120]/55"
            onClick={() => setDrawerOpen(false)}
          />
          <aside className="relative w-[264px] max-w-[85vw] bg-[#FFFFFF] dark:bg-[#111827] flex flex-col h-full shadow-xl border-r border-[#E2E8F0] dark:border-[#273244]">
            <div className="flex items-center justify-between px-5 h-16 border-b border-[#E2E8F0] dark:border-[#273244]">
              <BrandLogo size="sm" />
              <button
                type="button"
                aria-label="Tutup navigasi"
                onClick={() => setDrawerOpen(false)}
                className="p-2 rounded-[10px] text-[#475569] dark:text-[#94A3B8] hover:bg-[#F1F5F9] dark:hover:bg-[#1E293B]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <nav className="flex-1 overflow-y-auto px-3 py-4">{renderNavContent()}</nav>
            <div className="border-t border-[#E2E8F0] dark:border-[#273244] p-4 flex items-center gap-3">
              <div className="h-9 w-9 rounded-full bg-[#F0FDFA] dark:bg-[#2DD4BF]/15 text-[#0F766E] dark:text-[#2DD4BF] flex items-center justify-center text-[12px] font-bold shrink-0">
                {initials}
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-[13px] font-semibold text-[#0F172A] dark:text-[#F8FAFC] truncate">
                  {profile.displayName}
                </p>
                <p className="text-[12px] text-[#475569] dark:text-[#94A3B8] truncate">
                  {profile.isGuest ? 'Mode Belajar Tamu' : profile.role.replace(/_/g, ' ')}
                </p>
              </div>
            </div>
          </aside>
        </div>
      )}

      {/* Main Content Area */}
      <div className={`flex-1 flex flex-col min-w-0 ${focusMode ? '' : 'lg:pl-[248px]'}`}>
        {focusMode ? (
          <header className="sticky top-0 z-20 flex items-center justify-between gap-4 border-b border-[#E2E8F0] dark:border-[#273244] bg-[#FFFFFF]/95 dark:bg-[#111827]/95 backdrop-blur-sm px-4 sm:px-6 h-14">
            <div className="flex items-center gap-3 min-w-0">
              <BrandLogo size="sm" />
              <span className="hidden sm:inline text-[#CBD5E1] dark:text-[#334155]">|</span>
              <span className="rounded-full bg-[#F0FDFA] dark:bg-[#0F766E]/25 px-2.5 py-0.5 text-[11px] font-semibold text-[#0F766E] dark:text-[#2DD4BF]">
                Mode Fokus · {currentLabel}
              </span>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={onToggleDark}
                aria-label={darkMode ? 'Aktifkan mode terang' : 'Aktifkan mode gelap'}
                className="rounded-[10px] p-2 text-[#475569] dark:text-[#94A3B8] hover:bg-[#F1F5F9] dark:hover:bg-[#1E293B] hover:text-[#0F172A] dark:hover:text-[#F8FAFC] transition-colors"
              >
                {darkMode ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
              </button>
              {onExitFocusMode && activeView !== 'cat' && (
                <button
                  type="button"
                  onClick={onExitFocusMode}
                  className="rounded-[10px] border border-[#E2E8F0] dark:border-[#273244] px-3 py-1.5 text-[12px] font-semibold text-[#0F172A] dark:text-[#F8FAFC] hover:border-[#0F766E] transition-colors"
                >
                  Tampilkan Menu
                </button>
              )}
              {activeView !== 'cat' && (
                <button
                  type="button"
                  onClick={() => handleNavigateView('dashboard')}
                  className="rounded-[10px] bg-[#0F172A] dark:bg-[#1E293B] px-3 py-1.5 text-[12px] font-semibold text-white hover:opacity-90 transition-opacity"
                >
                  Dashboard
                </button>
              )}
            </div>
          </header>
        ) : (
          <header className="sticky top-0 z-20 flex items-center justify-between gap-4 border-b border-[#E2E8F0] dark:border-[#273244] bg-[#FFFFFF]/95 dark:bg-[#111827]/95 backdrop-blur-sm px-4 sm:px-6 h-16">
            <div className="flex items-center gap-3 min-w-0">
              <button
                type="button"
                aria-label="Buka navigasi lengkap"
                onClick={() => setDrawerOpen(true)}
                className="lg:hidden rounded-[10px] p-2 text-[#475569] dark:text-[#94A3B8] hover:bg-[#F1F5F9] dark:hover:bg-[#1E293B]"
              >
                <Menu className="h-5 w-5" />
              </button>
              <div className="flex items-center gap-2 text-[14px] min-w-0">
                <span className="hidden sm:inline text-[#475569] dark:text-[#94A3B8] whitespace-nowrap">
                  LulusAja
                </span>
                <span className="hidden sm:inline text-[#E2E8F0] dark:text-[#273244]">/</span>
                <span className="font-heading font-semibold text-[#0F172A] dark:text-[#F8FAFC] truncate">
                  {currentLabel}
                </span>
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0 relative">
              {canAccessAdmin && (
                <button
                  type="button"
                  onClick={() => handleNavigateView(activeView === 'admin' ? 'dashboard' : 'admin')}
                  className="rounded-[10px] bg-[#0F766E] hover:bg-[#115E59] dark:bg-[#14B8A6] dark:hover:bg-[#0D9488] px-3 py-1.5 text-[12px] font-semibold text-white dark:text-[#042F2E] whitespace-nowrap transition-colors"
                >
                  {activeView === 'admin' ? 'Mode Peserta' : 'Panel Admin'}
                </button>
              )}
              <button
                type="button"
                onClick={onToggleDark}
                aria-label={darkMode ? 'Aktifkan mode terang' : 'Aktifkan mode gelap'}
                className="rounded-[10px] p-2 text-[#475569] dark:text-[#94A3B8] hover:bg-[#F1F5F9] dark:hover:bg-[#1E293B] hover:text-[#0F172A] dark:hover:text-[#F8FAFC] transition-colors"
              >
                {darkMode ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
              </button>

              <button
                type="button"
                onClick={() => setNotifOpen((v) => !v)}
                aria-label="Buka pusat notifikasi"
                className="relative rounded-[10px] p-2 text-[#475569] dark:text-[#94A3B8] hover:bg-[#F1F5F9] dark:hover:bg-[#1E293B] hover:text-[#0F172A] dark:hover:text-[#F8FAFC] transition-colors"
              >
                <Bell className="h-4 w-4" />
                {unreadCount > 0 && (
                  <span className="absolute right-0.5 top-0.5 inline-flex h-4 min-w-[16px] items-center justify-center rounded-full bg-[#0F766E] dark:bg-[#2DD4BF] px-1 text-[10px] font-bold text-white dark:text-[#0B1120] leading-none ring-2 ring-[#FFFFFF] dark:ring-[#111827]">
                    {unreadCount > 9 ? '9+' : unreadCount}
                  </span>
                )}
              </button>

              <button
                type="button"
                onClick={() =>
                  onOpenSettingsTab ? onOpenSettingsTab('profile') : handleNavigateView('settings')
                }
                aria-label="Buka profil saya"
                className="hidden sm:inline-flex h-8 w-8 rounded-full bg-[#F0FDFA] dark:bg-[#2DD4BF]/15 text-[#0F766E] dark:text-[#2DD4BF] items-center justify-center text-[11px] font-bold tracking-wide hover:ring-2 hover:ring-[#0F766E]/40 transition-all"
              >
                {initials}
              </button>

              {notifOpen && (
                <div className="absolute right-0 top-12 w-80 max-w-[90vw] rounded-[14px] border border-[#E2E8F0] dark:border-[#273244] bg-[#FFFFFF] dark:bg-[#111827] shadow-lg p-4 z-40">
                  <div className="flex items-center justify-between mb-3">
                    <h3 className="font-heading text-[14px] font-semibold text-[#0F172A] dark:text-[#F8FAFC]">
                      Notifikasi ({unreadCount})
                    </h3>
                    <button
                      type="button"
                      onClick={onMarkAllRead}
                      className="text-[12px] font-medium text-[#0F766E] dark:text-[#2DD4BF] hover:underline"
                    >
                      Tandai dibaca
                    </button>
                  </div>
                  <div className="divide-y divide-[#E2E8F0] dark:divide-[#273244] max-h-64 overflow-y-auto">
                    {notifications.length === 0 ? (
                      <p className="text-[12px] text-[#475569] dark:text-[#94A3B8] py-4 text-center">
                        Belum ada notifikasi.
                      </p>
                    ) : (
                      notifications.map((n) => (
                        <button
                          key={n.id}
                          type="button"
                          onClick={() => {
                            if (n.targetView) handleNavigateView(n.targetView);
                            else setNotifOpen(false);
                          }}
                          className="w-full text-left py-2.5 text-[12px] hover:bg-[#F8FAFC] dark:hover:bg-[#1E293B] rounded-lg px-2 transition-colors"
                        >
                          <p
                            className={`font-semibold ${
                              n.read
                                ? 'text-[#475569] dark:text-[#94A3B8]'
                                : 'text-[#0F172A] dark:text-[#F8FAFC]'
                            }`}
                          >
                            {n.title}
                          </p>
                          <p className="text-[#475569] dark:text-[#94A3B8] mt-0.5 leading-relaxed">
                            {n.message}
                          </p>
                        </button>
                      ))
                    )}
                  </div>
                </div>
              )}
            </div>
          </header>
        )}

        {!focusMode && entitlement?.isPreviewMode && (
          <div className="bg-[#B45309]/10 border-b border-[#B45309]/25 px-4 sm:px-6 py-2.5 flex flex-wrap items-center justify-between gap-3 text-[12px]">
            <p className="font-medium text-[#B45309] dark:text-[#FCD34D]">
              Mode Pratinjau Paket Aktif: <strong>{previewMode}</strong> — Peran asli Super Administrator dan Owner Lifetime tetap terlindungi.
            </p>
            {onExitPreviewMode && (
              <button
                type="button"
                onClick={onExitPreviewMode}
                className="rounded-[8px] bg-[#B45309] hover:bg-[#92400E] px-3 py-1.5 text-[12px] font-semibold text-white whitespace-nowrap"
              >
                Kembali ke Akses Penuh Owner
              </button>
            )}
          </div>
        )}

        <main
          className={`flex-1 mx-auto w-full ${
            focusMode
              ? 'max-w-[1200px] px-4 lg:px-6 py-5 pb-10'
              : 'max-w-[1440px] px-4 lg:px-8 py-6 lg:py-8 pb-24 lg:pb-12'
          }`}
        >
          {children}
        </main>

        {/* Mobile Bottom Navigation */}
        {!focusMode && (
          <nav
            aria-label="Navigasi bawah seluler"
            className="lg:hidden fixed bottom-0 inset-x-0 z-30 h-[62px] border-t border-[#E2E8F0] dark:border-[#273244] bg-[#FFFFFF]/95 dark:bg-[#111827]/95 backdrop-blur-sm grid grid-cols-5"
          >
            {MOBILE_BOTTOM_NAV.map((item) => {
              const Icon = item.icon;
              const active = item.matchViews.includes(activeView);
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleNavigateView(item.id)}
                  className={`flex flex-col items-center justify-center gap-0.5 text-[11px] font-medium transition-colors whitespace-nowrap ${
                    active
                      ? 'text-[#0F766E] dark:text-[#2DD4BF] font-semibold'
                      : 'text-[#475569] dark:text-[#94A3B8]'
                  }`}
                >
                  <Icon className="h-5 w-5" />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </nav>
        )}
      </div>
    </div>
  );
}
