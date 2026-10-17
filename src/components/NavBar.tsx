import { Home, BookOpen, Plus, Shield, MoreHorizontal } from 'lucide-react';
import { motion } from 'motion/react';
import { NavTab, ThemeMode, AppPage } from '../types';
import { triggerHaptic } from '../lib/capacitor';

interface NavBarProps {
  activeTab: NavTab;
  currentPage?: AppPage;
  theme: ThemeMode;
  isSettings?: boolean;
  isNavbarFloating?: boolean;
  onSelectTab: (tab: NavTab) => void;
  onOpenDiary?: () => void;
  onOpenTodo?: () => void;
  onOpenNewNote: () => void;
  onOpenDrawer: () => void;
}

export function NavBar({
  activeTab,
  currentPage = 'main',
  theme,
  isSettings = false,
  isNavbarFloating = false,
  onSelectTab,
  onOpenDiary,
  onOpenTodo,
  onOpenNewNote,
  onOpenDrawer,
}: NavBarProps) {
  const isDark = theme === 'dark';
  const isDiaryActive = !isSettings && (currentPage === 'diary' || (currentPage === 'main' && activeTab === 'diary'));
  const isSafeActive = !isSettings && (currentPage === 'safe' || (currentPage === 'main' && (activeTab === 'vault' || activeTab === 'safe')));
  const isHomeActive = !isSettings && currentPage === 'main' && !isDiaryActive && !isSafeActive;

  return (
    <nav
      id="bottom-nav-bar"
      aria-label="Main Navigation"
      className={
        isNavbarFloating
          ? 'fixed bottom-[max(1rem,env(safe-area-inset-bottom))] left-0 right-0 z-30 px-4 flex justify-center pointer-events-none md:hidden'
          : `fixed bottom-0 left-0 right-0 z-30 w-full backdrop-blur-2xl pb-[max(0.5rem,env(safe-area-inset-bottom))] pt-1 px-4 flex justify-center pointer-events-auto md:hidden transition-colors duration-200 ${
              isDark ? 'bg-[#0e1317]/95 border-t border-[rgba(56,163,194,0.18)]' : 'bg-[#fcf8f2]/95 border-t border-[#ede4d8]'
            }`
      }
    >
      <div
        className={
          isNavbarFloating
            ? `pointer-events-auto w-full max-w-sm rounded-full px-2 py-1.5 flex items-center justify-between backdrop-blur-2xl transition-all duration-200 border ${
                isDark
                  ? 'bg-[#12181d]/95 border-[rgba(56,163,194,0.25)] shadow-[0_12px_36px_rgba(0,0,0,0.6)]'
                  : 'bg-white/95 border-[#ede4d8] shadow-[0_12px_36px_rgba(26,93,116,0.12)]'
              }`
            : 'w-full max-w-sm px-2 py-1 flex items-center justify-between'
        }
      >
        {/* 1. Home button */}
        <button
          id="nav-btn-home"
          type="button"
          onClick={() => {
            triggerHaptic('selection');
            onSelectTab('home');
          }}
          className="relative flex-1 py-2.5 flex flex-col items-center justify-center rounded-full transition-colors group"
          aria-label="Home"
        >
          {isHomeActive && (
            <motion.div
              layoutId="nav-pill"
              className={`absolute inset-0 rounded-full ${
                isDark ? 'bg-[#172228] border border-[#1a5d74]/50' : 'bg-white shadow-xs border border-[#ede4d8]'
              }`}
              transition={{ type: 'spring', stiffness: 380, damping: 30 }}
            />
          )}
          <Home
            className={`w-5 h-5 relative z-10 transition-colors ${
              isHomeActive
                ? isDark
                  ? 'text-[#7dd0e4]'
                  : 'text-[#1a5d74]'
                : isDark
                ? 'text-[#c3ccd4]/70 group-hover:text-[#7dd0e4]'
                : 'text-neutral-500 group-hover:text-[#1a5d74]'
            }`}
            strokeWidth={isHomeActive ? 2.2 : 1.8}
          />
        </button>

        {/* 2. Diary button (2nd button, replaced Todo) */}
        <button
          id="nav-btn-diary"
          type="button"
          onClick={() => {
            triggerHaptic('selection');
            if (onOpenDiary) {
              onOpenDiary();
            } else {
              onSelectTab('diary');
            }
          }}
          className="relative flex-1 py-2.5 flex flex-col items-center justify-center rounded-full transition-colors group"
          aria-label="Diary"
        >
          {isDiaryActive && (
            <motion.div
              layoutId="nav-pill"
              className={`absolute inset-0 rounded-full ${
                isDark ? 'bg-[#172228] border border-[#1a5d74]/50' : 'bg-white shadow-xs border border-[#ede4d8]'
              }`}
              transition={{ type: 'spring', stiffness: 380, damping: 30 }}
            />
          )}
          <BookOpen
            className={`w-5 h-5 relative z-10 transition-colors ${
              isDiaryActive
                ? isDark
                  ? 'text-[#7dd0e4]'
                  : 'text-[#1a5d74]'
                : isDark
                ? 'text-[#c3ccd4]/70 group-hover:text-[#7dd0e4]'
                : 'text-neutral-500 group-hover:text-[#1a5d74]'
            }`}
            strokeWidth={isDiaryActive ? 2.2 : 1.8}
          />
        </button>

        {/* 3. Center (+) button */}
        <div className="flex-1 flex items-center justify-center px-1">
          <button
            id="nav-btn-create"
            type="button"
            onClick={() => {
              triggerHaptic('medium');
              onOpenNewNote();
            }}
            className={`w-12 h-12 rounded-full flex items-center justify-center active:scale-95 transition-all shadow-lg ${
              isDark
                ? 'bg-[#1a5d74] text-[#fcf8f2] hover:bg-[#206f89] border border-[#2d85a0]/40 shadow-sm shadow-[#1a5d74]/40 ring-2 ring-[#f4bebb]/30'
                : 'bg-[#1a5d74] text-white hover:bg-[#154b5e] shadow-[#1a5d74]/25 ring-2 ring-[#f4bebb]/60'
            }`}
            aria-label="Create new note"
          >
            <Plus className="w-6 h-6 stroke-[2.4]" />
          </button>
        </div>

        {/* 4. Safe button (4th button) */}
        <button
          id="nav-btn-safe"
          type="button"
          onClick={() => {
            triggerHaptic('selection');
            onSelectTab('safe');
          }}
          className="relative flex-1 py-2.5 flex flex-col items-center justify-center rounded-full transition-colors group"
          aria-label="Safe"
        >
          {isSafeActive && (
            <motion.div
              layoutId="nav-pill"
              className={`absolute inset-0 rounded-full ${
                isDark ? 'bg-[#172228] border border-[#1a5d74]/50' : 'bg-white shadow-xs border border-[#ede4d8]'
              }`}
              transition={{ type: 'spring', stiffness: 380, damping: 30 }}
            />
          )}
          <Shield
            className={`w-5 h-5 relative z-10 transition-colors ${
              isSafeActive
                ? isDark
                  ? 'text-[#7dd0e4]'
                  : 'text-[#1a5d74]'
                : isDark
                ? 'text-[#c3ccd4]/70 group-hover:text-[#7dd0e4]'
                : 'text-neutral-500 group-hover:text-[#1a5d74]'
            }`}
            strokeWidth={isSafeActive ? 2.2 : 1.8}
          />
        </button>

        {/* 5. More button (opens drawer menu) */}
        <button
          id="nav-btn-more"
          type="button"
          onClick={() => {
            triggerHaptic('light');
            onOpenDrawer();
          }}
          className="relative flex-1 py-2.5 flex flex-col items-center justify-center rounded-full transition-colors group"
          aria-label="More menu"
        >
          <MoreHorizontal
            className={`w-5 h-5 relative z-10 transition-colors ${
              isDark
                ? 'text-[#c3ccd4]/70 group-hover:text-[#38a3c2]'
                : 'text-neutral-500 group-hover:text-[#1a5d74]'
            }`}
            strokeWidth={1.8}
          />
        </button>
      </div>
    </nav>
  );
}
