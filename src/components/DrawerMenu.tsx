import { motion, AnimatePresence } from 'motion/react';
import {
  Bookmark,
  Settings,
  ListTodo,
  Archive,
  Moon,
  Sun,
} from 'lucide-react';
import { ThemeMode } from '../types';

interface DrawerMenuProps {
  isOpen: boolean;
  onClose: () => void;
  onSelectItem?: (item: string) => void;
  theme: ThemeMode;
  onToggleTheme: () => void;
  isReorderMode?: boolean;
  onToggleReorder?: () => void;
}

export function DrawerMenu({
  isOpen,
  onClose,
  onSelectItem,
  theme,
  onToggleTheme,
}: DrawerMenuProps) {
  const isDark = theme === 'dark';

  // Modules available in drawer menu (Todo moved here from nav bar)
  const modules = [
    { id: 'favorites', label: 'Favourites', icon: Bookmark },
    { id: 'todo', label: 'Todo', icon: ListTodo },
    { id: 'archive', label: 'Archive', icon: Archive },
    { id: 'settings', label: 'Settings', icon: Settings },
  ];

  const handleModuleClick = (id: string) => {
    onSelectItem?.(id);
    onClose();
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-50 flex flex-col justify-end pointer-events-auto">
          {/* Backdrop overlay */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            onClick={onClose}
            className="absolute inset-0 bg-black/60 backdrop-blur-sm"
          />

          {/* Drawer sheet matching the requested UI design */}
          <motion.div
            initial={{ y: '100%' }}
            animate={{ y: 0 }}
            exit={{ y: '100%' }}
            transition={{ duration: 0.32, ease: [0.22, 1, 0.36, 1] }}
            className={`relative w-full max-w-md mx-auto rounded-t-3xl pt-3 pb-6 px-5 shadow-2xl transition-colors duration-200 border-t ${
              isDark ? 'bg-[#12181d] text-[#fcf8f2] border-[rgba(44,140,168,0.22)]' : 'bg-[#fcf8f2] text-neutral-900 border-[#ede4d8]'
            }`}
          >
            {/* Top drag handle */}
            <div className="flex justify-center pb-3">
              <div
                className={`w-12 h-1 rounded-full ${
                  isDark ? 'bg-[rgba(44,140,168,0.25)]' : 'bg-[#ede4d8]'
                }`}
              />
            </div>

            {/* Features & Modules Section */}
            <div className="mb-3 mt-1">
              <div
                className={`text-[11px] font-bold tracking-wider uppercase mb-2.5 px-0.5 ${
                  isDark ? 'text-[#8899a6]' : 'text-neutral-500'
                }`}
              >
                FEATURES & MODULES
              </div>

              {/* Grid with cards (3 columns for Favourites, Diary, Settings) */}
              <div className="grid grid-cols-4 gap-2">
                {modules.map((module) => {
                  const Icon = module.icon;
                  return (
                    <button
                      key={module.id}
                      id={`module-btn-${module.id}`}
                      type="button"
                      onClick={() => handleModuleClick(module.id)}
                      className={`py-3 px-2 rounded-2xl flex flex-col items-center justify-center text-center gap-1.5 min-h-[70px] active:scale-95 transition-all border ${
                        isDark
                          ? 'bg-[#151c22] hover:bg-[#1b232a] border-[rgba(44,140,168,0.22)] text-[#c3ccd4] hover:text-[#fcf8f2] shadow-xs'
                          : 'bg-white hover:bg-[#faf6f0] border-[#ede4d8] text-neutral-800 hover:text-[#1a5d74] shadow-xs'
                      }`}
                    >
                      <Icon
                        className={`w-5 h-5 sm:w-5.5 sm:h-5.5 stroke-[1.8] ${
                          isDark ? 'text-[#7dd0e4]' : 'text-[#1a5d74]'
                        }`}
                      />
                      <span className="text-xs font-medium tracking-tight line-clamp-1 leading-tight">
                        {module.label}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Theme row at bottom - no split lines */}
            <div className="flex items-center justify-between px-1 pt-3 pb-1 mt-1">
              <div
                onClick={onToggleTheme}
                role="button"
                tabIndex={0}
                className="cursor-pointer select-none"
              >
                <span
                  className={`text-sm ${
                    isDark ? 'text-[#8899a6]' : 'text-neutral-500'
                  }`}
                >
                  Theme:{' '}
                </span>
                <span className={`text-sm font-semibold ${isDark ? 'text-[#7dd0e4]' : 'text-[#1a5d74]'}`}>
                  {isDark ? 'Dark Mode' : 'Light Mode'}
                </span>
              </div>

              {/* Round theme toggle icon button */}
              <button
                id="drawer-theme-toggle-btn"
                type="button"
                onClick={onToggleTheme}
                aria-label={`Switch to ${isDark ? 'light' : 'dark'} mode`}
                className={`w-9 h-9 rounded-full flex items-center justify-center active:scale-90 transition-all ${
                  isDark
                    ? 'bg-[#151c22] text-[#7dd0e4] hover:text-[#fcf8f2] border border-[rgba(44,140,168,0.25)] hover:bg-[#1b232a]'
                    : 'bg-white text-[#1a5d74] hover:bg-[#faf6f0] border border-[#ede4d8] shadow-2xs'
                }`}
              >
                {isDark ? (
                  <Sun className="w-4 h-4 stroke-[2]" />
                ) : (
                  <Moon className="w-4 h-4 stroke-[2]" />
                )}
              </button>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
