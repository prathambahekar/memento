import { motion, AnimatePresence } from 'motion/react';
import { Palette, Moon, Sun, Layout, Check, Keyboard, X } from 'lucide-react';
import { ThemeMode } from '../types';
import { triggerHaptic } from '../lib/capacitor';

interface AppearanceDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  theme: ThemeMode;
  onToggleTheme: () => void;
  isNavbarFloating: boolean;
  onToggleNavbarFloating: () => void;
  autoOpenKeyboard?: boolean;
  onToggleAutoOpenKeyboard?: () => void;
}

export function AppearanceDrawer({
  isOpen,
  onClose,
  theme,
  onToggleTheme,
  isNavbarFloating,
  onToggleNavbarFloating,
  autoOpenKeyboard = false,
  onToggleAutoOpenKeyboard,
}: AppearanceDrawerProps) {
  const isDark = theme === 'dark';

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

          {/* Drawer sheet */}
          <motion.div
            initial={{ y: '100%' }}
            animate={{ y: 0 }}
            exit={{ y: '100%' }}
            transition={{ duration: 0.32, ease: [0.22, 1, 0.36, 1] }}
            className={`relative w-full max-w-lg mx-auto rounded-t-3xl pt-3 pb-8 px-6 shadow-2xl transition-colors duration-200 ${
              isDark ? 'bg-[#12181d] text-[#fbfaf7]' : 'bg-white text-neutral-900'
            }`}
          >
            {/* Top drag handle */}
            <div className="flex justify-center pb-3">
              <div
                className={`w-12 h-1 rounded-full ${
                  isDark ? 'bg-[rgba(56,163,194,0.25)]' : 'bg-[#ede4d8]'
                }`}
              />
            </div>

            {/* Title Header */}
            <div className="flex items-center justify-between pb-2 mb-4">
              <div className="flex items-center gap-3">
                <div
                  className={`w-10 h-10 rounded-2xl flex items-center justify-center ${
                    isDark
                      ? 'bg-[#151c22] text-[#38a3c2] border border-[rgba(56,163,194,0.2)]'
                      : 'bg-[#fcf8f2] text-[#1a5d74] border border-[#ede4d8]'
                  }`}
                >
                  <Palette className="w-5 h-5 stroke-[1.8]" />
                </div>
                <div>
                  <h2 className="text-base font-bold tracking-tight">Appearance</h2>
                  <p className={`text-xs ${isDark ? 'text-[#7b8e9c]' : 'text-neutral-500'}`}>
                    Theme & layout customization
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={onClose}
                aria-label="Close appearance drawer"
                className={`w-8 h-8 rounded-full hidden sm:flex items-center justify-center active:scale-95 transition-all ${
                  isDark
                    ? 'bg-[#151c22] text-[#7b8e9c] hover:text-[#fbfaf7] border border-[rgba(56,163,194,0.18)]'
                    : 'bg-[#fcf8f2] text-neutral-600 hover:text-[#1a5d74] border border-[#ede4d8]'
                }`}
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-4">
              {/* CARD 1: Theme Switcher Card */}
              <div
                className={`p-4 rounded-2xl border transition-all ${
                  isDark
                    ? 'bg-[#151c22] border-[rgba(56,163,194,0.18)] shadow-xs'
                    : 'bg-white border-[#ede4d8] shadow-xs'
                }`}
              >
                <div className="flex items-center justify-between mb-3">
                  <div className="flex items-center gap-3">
                    <div
                      className={`w-9 h-9 rounded-xl flex items-center justify-center ${
                        isDark ? 'bg-[#1b232a] text-amber-400' : 'bg-[#fcf8f2] text-amber-500 border border-[#ede4d8] shadow-xs'
                      }`}
                    >
                      {isDark ? <Moon className="w-4.5 h-4.5" /> : <Sun className="w-4.5 h-4.5" />}
                    </div>
                    <div>
                      <h3 className="text-sm font-bold">Color Theme</h3>
                      <p className={`text-xs ${isDark ? 'text-[#7b8e9c]' : 'text-neutral-500'}`}>
                        {isDark ? 'Dark Mode' : 'Light Mode'}
                      </p>
                    </div>
                  </div>
                </div>

                {/* Segmented Picker */}
                <div
                  className={`p-1 rounded-xl flex items-center gap-1 ${
                    isDark ? 'bg-[#0e1317] border border-[rgba(56,163,194,0.18)]' : 'bg-[#fcf8f2] border border-[#ede4d8]'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => {
                      if (isDark) {
                        triggerHaptic('selection');
                        onToggleTheme();
                      }
                    }}
                    className={`flex-1 py-2 rounded-lg text-xs font-semibold flex items-center justify-center gap-2 transition-all ${
                      !isDark
                        ? 'bg-[#1a5d74] text-white shadow-xs font-bold'
                        : 'text-[#7b8e9c] hover:text-[#fbfaf7]'
                    }`}
                  >
                    <Sun className="w-3.5 h-3.5" />
                    <span>Light</span>
                    {!isDark && <Check className="w-3.5 h-3.5 ml-0.5" />}
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      if (!isDark) {
                        triggerHaptic('selection');
                        onToggleTheme();
                      }
                    }}
                    className={`flex-1 py-2 rounded-lg text-xs font-semibold flex items-center justify-center gap-2 transition-all ${
                      isDark
                        ? 'bg-[#38a3c2] text-[#091216] shadow-sm font-bold'
                        : 'text-neutral-600 hover:text-[#1a5d74]'
                    }`}
                  >
                    <Moon className="w-3.5 h-3.5" />
                    <span>Dark</span>
                    {isDark && <Check className="w-3.5 h-3.5 ml-0.5" />}
                  </button>
                </div>
              </div>

              {/* CARD 2: Navigation Bar Style Switch Card */}
              <div
                className={`p-4 rounded-2xl border transition-all ${
                  isDark
                    ? 'bg-[#151c22] border-[rgba(56,163,194,0.18)] shadow-xs'
                    : 'bg-white border-[#ede4d8] shadow-xs'
                }`}
              >
                <div className="flex items-center justify-between mb-3">
                  <div className="flex items-center gap-3">
                    <div
                      className={`w-9 h-9 rounded-xl flex items-center justify-center ${
                        isDark ? 'bg-[#1b232a] text-[#38a3c2]' : 'bg-[#fcf8f2] text-[#1a5d74] border border-[#ede4d8]'
                      }`}
                    >
                      <Layout className="w-4.5 h-4.5" />
                    </div>
                    <div>
                      <h3 className="text-sm font-bold">Navigation Bar Style</h3>
                      <p className={`text-xs ${isDark ? 'text-[#7b8e9c]' : 'text-neutral-500'}`}>
                        {isNavbarFloating ? 'Floating Capsule' : 'Static Docked (Default)'}
                      </p>
                    </div>
                  </div>
                </div>

                {/* Segmented Picker */}
                <div
                  className={`p-1 rounded-xl flex items-center gap-1 ${
                    isDark ? 'bg-[#0e1317] border border-[rgba(56,163,194,0.18)]' : 'bg-[#fcf8f2] border border-[#ede4d8]'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => {
                      if (isNavbarFloating) {
                        triggerHaptic('selection');
                        onToggleNavbarFloating();
                      }
                    }}
                    className={`flex-1 py-2 rounded-lg text-xs font-semibold flex items-center justify-center gap-2 transition-all ${
                      !isNavbarFloating
                        ? isDark
                          ? 'bg-[#38a3c2] text-[#091216] shadow-sm font-bold'
                          : 'bg-[#1a5d74] text-white shadow-xs font-bold'
                        : isDark
                        ? 'text-[#7b8e9c] hover:text-[#fbfaf7]'
                        : 'text-neutral-600 hover:text-[#1a5d74]'
                    }`}
                  >
                    <span>Static Docked</span>
                    {!isNavbarFloating && <Check className="w-3.5 h-3.5 ml-0.5" />}
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      if (!isNavbarFloating) {
                        triggerHaptic('selection');
                        onToggleNavbarFloating();
                      }
                    }}
                    className={`flex-1 py-2 rounded-lg text-xs font-semibold flex items-center justify-center gap-2 transition-all ${
                      isNavbarFloating
                        ? isDark
                          ? 'bg-[#38a3c2] text-[#091216] shadow-sm font-bold'
                          : 'bg-[#1a5d74] text-white shadow-xs font-bold'
                        : isDark
                        ? 'text-[#7b8e9c] hover:text-[#fbfaf7]'
                        : 'text-neutral-600 hover:text-[#1a5d74]'
                    }`}
                  >
                    <span>Floating</span>
                    {isNavbarFloating && <Check className="w-3.5 h-3.5 ml-0.5" />}
                  </button>
                </div>
              </div>

              {/* CARD 3: Auto Open Keyboard */}
              <div
                id="appearance-auto-open-keyboard-card"
                onClick={() => {
                  triggerHaptic('selection');
                  onToggleAutoOpenKeyboard?.();
                }}
                role="button"
                tabIndex={0}
                className={`p-4 rounded-2xl border cursor-pointer active:scale-[0.99] transition-all flex items-center justify-between ${
                  isDark
                    ? 'bg-[#151c22] border-[rgba(56,163,194,0.18)] hover:bg-[#1b232a]'
                    : 'bg-white border-[#ede4d8] hover:bg-[#faf6f0] shadow-xs'
                }`}
              >
                <div className="flex items-center gap-3 min-w-0 pr-2">
                  <div
                    className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${
                      isDark ? 'bg-[#1b232a] text-[#38a3c2]' : 'bg-[#fcf8f2] text-[#1a5d74] border border-[#ede4d8] shadow-xs'
                    }`}
                  >
                    <Keyboard className="w-4.5 h-4.5 stroke-[1.8]" />
                  </div>
                  <div className="min-w-0">
                    <h3 className="text-sm font-bold truncate">Auto Open Keyboard</h3>
                    <p className={`text-xs truncate ${isDark ? 'text-[#7b8e9c]' : 'text-neutral-500'}`}>
                      Auto-open soft keyboard when focusing inputs & search
                    </p>
                  </div>
                </div>

                <div className="shrink-0 flex items-center">
                  <div
                    role="switch"
                    aria-checked={autoOpenKeyboard}
                    className={`relative inline-flex h-7 w-12 shrink-0 cursor-pointer rounded-full p-0.5 transition-colors duration-200 ease-in-out ${
                      autoOpenKeyboard
                        ? isDark
                          ? 'bg-[#38a3c2]'
                          : 'bg-[#1a5d74]'
                        : isDark
                        ? 'bg-[#1b232a] border border-[rgba(56,163,194,0.2)]'
                        : 'bg-neutral-300'
                    }`}
                  >
                    <motion.span
                      layout
                      transition={{ type: 'spring', stiffness: 500, damping: 32 }}
                      className={`pointer-events-none inline-block h-6 w-6 rounded-full bg-white shadow-sm ring-0 ${
                        autoOpenKeyboard ? 'translate-x-5' : 'translate-x-0'
                      }`}
                    />
                  </div>
                </div>
              </div>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
