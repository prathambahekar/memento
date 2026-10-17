import { useState, useEffect, useMemo } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  ArrowLeft,
  Palette,
  Database,
  Info,
  ChevronRight,
  Download,
  Trash2,
  Check,
  Moon,
  Sun,
  X,
  Search,
  Keyboard,
  FileText,
  Sparkles,
} from 'lucide-react';
import { ThemeMode } from '../types';
import { NoteItem } from './EmptyBody';
import { DataDrawer } from './DataDrawer';
import { AppearanceDrawer } from './AppearanceDrawer';
import { useIsDesktop } from '../hooks/useIsDesktop';
import { getAppVersion, triggerHaptic } from '../lib/capacitor';

interface SettingsPageProps {
  theme: ThemeMode;
  notes: NoteItem[];
  isNavbarFloating?: boolean;
  autoOpenKeyboard?: boolean;
  onBack: () => void;
  onOpenSearch?: () => void;
  onSelectNote?: (note: NoteItem) => void;
  onToggleTheme: () => void;
  onToggleNavbarFloating?: () => void;
  onToggleAutoOpenKeyboard?: () => void;
  onClearAllNotes?: () => void;
  onImportNotes?: (notes: NoteItem[]) => void;
  onSeedSampleData?: () => void;
}

export function SettingsPage({
  theme,
  notes,
  isNavbarFloating = false,
  autoOpenKeyboard = false,
  onBack,
  onOpenSearch,
  onSelectNote,
  onToggleTheme,
  onToggleNavbarFloating,
  onToggleAutoOpenKeyboard,
  onClearAllNotes,
  onImportNotes,
  onSeedSampleData,
}: SettingsPageProps) {
  const isDark = theme === 'dark';
  const isDesktop = useIsDesktop();
  const [activeModal, setActiveModal] = useState<'none' | 'data' | 'info'>('none');
  const [isAppearanceDrawerOpen, setIsAppearanceDrawerOpen] = useState(false);
  const [copiedNotification, setCopiedNotification] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [appInfo, setAppInfo] = useState<{ name: string; version: string; build: string }>({
    name: 'Memento',
    version: '1.0.0',
    build: '1',
  });

  useEffect(() => {
    getAppVersion().then(setAppInfo).catch(() => {});
  }, []);

  const query = searchQuery.trim().toLowerCase();

  const matchesAppearance =
    !query ||
    'appearance customization theme navigation layout dark light mode floating'.includes(query);

  const matchesKeyboard =
    !query ||
    'auto open keyboard soft typing input focus'.includes(query);

  const matchesData =
    !query ||
    'data storage management backup export import clear reset json delete'.includes(query);

  const matchesInfo =
    !query ||
    'app info memento version build about offline notebook'.includes(query);

  const matchingNotes = useMemo(() => {
    if (!query) return [];
    return notes
      .filter((n) => !n.isArchived)
      .filter(
        (n) =>
          n.title.toLowerCase().includes(query) ||
          n.content.toLowerCase().includes(query) ||
          (n.email && n.email.toLowerCase().includes(query)) ||
          (n.service && n.service.toLowerCase().includes(query))
      )
      .slice(0, 8);
  }, [notes, query]);

  const hasAnyMatch =
    !query ||
    matchesAppearance ||
    matchesKeyboard ||
    matchesData ||
    matchesInfo ||
    matchingNotes.length > 0;

  const handleExportData = () => {
    const dataStr = 'data:text/json;charset=utf-8,' + encodeURIComponent(JSON.stringify(notes, null, 2));
    const downloadAnchor = document.createElement('a');
    downloadAnchor.setAttribute('href', dataStr);
    downloadAnchor.setAttribute('download', `memento-notes-backup-${new Date().toISOString().slice(0, 10)}.json`);
    document.body.appendChild(downloadAnchor);
    downloadAnchor.click();
    downloadAnchor.remove();

    setCopiedNotification(true);
    setTimeout(() => setCopiedNotification(false), 2500);
  };

  return (
    <motion.div
      initial={{ opacity: 0, x: 20 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: 20 }}
      transition={{ duration: 0.22, ease: 'easeOut' }}
      className={`relative w-full h-full flex flex-col transition-colors duration-200 ${
        isDark ? 'bg-[#0e1317] text-[#fbfaf7]' : 'bg-[#fcf8f2] text-neutral-900'
      }`}
    >
      {/* Top Bar with Back Button, Desktop Search Bar, and Mobile Search Button */}
      <header className="px-5 md:px-8 pt-[max(calc(var(--safe-top,0px)+0.75rem),1.25rem)] md:pt-6 pb-2.5 flex items-center justify-between z-10 shrink-0 max-w-2xl md:max-w-4xl lg:max-w-5xl mx-auto w-full">
        <div className="flex items-center gap-3">
          <button
            id="settings-back-btn"
            type="button"
            onClick={onBack}
            aria-label="Back"
            className={`w-10 h-10 rounded-full flex items-center justify-center active:scale-90 transition-all cursor-pointer ${
              isDark
                ? 'bg-[#151c22] text-[#38a3c2] hover:text-white hover:bg-[#1b232a] border border-[rgba(56,163,194,0.18)]'
                : 'bg-white text-[#1a5d74] hover:text-[#124353] hover:bg-[#faf6f0] border border-[#ede4d8]'
            }`}
          >
            <ArrowLeft className="w-5 h-5 stroke-[2]" />
          </button>
          <h2 className="text-xl font-bold tracking-tight select-none">Settings</h2>
        </div>

        {/* Center: Desktop Flexible Search Bar (Same kind as TopBar) */}
        <div className="hidden md:flex flex-1 justify-center max-w-sm lg:max-w-md xl:max-w-lg mx-4">
          <div
            className={`flex items-center gap-2.5 px-4 h-10 lg:h-11 rounded-full w-full transition-all duration-200 group border shadow-xs ${
              isDark
                ? 'bg-[#151c22] hover:bg-[#1b232a] border-[rgba(56,163,194,0.22)] focus-within:border-[#38a3c2] focus-within:bg-[#151c22] focus-within:ring-2 focus-within:ring-[#38a3c2]/15'
                : 'bg-white hover:bg-[#faf6f0] border-[#ede4d8] focus-within:border-[#1a5d74] focus-within:bg-white focus-within:ring-2 focus-within:ring-[#1a5d74]/15'
            }`}
          >
            <Search
              className={`w-4.5 h-4.5 shrink-0 transition-colors ${
                isDark
                  ? 'text-[#38a3c2] group-focus-within:text-[#38a3c2]'
                  : 'text-[#1a5d74]/70 group-focus-within:text-[#1a5d74]'
              }`}
              strokeWidth={2}
            />
            <input
              id="settings-search-input"
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search settings, preferences, or notes..."
              className={`w-full bg-transparent text-sm font-normal outline-none transition-colors ${
                isDark
                  ? 'text-white placeholder-neutral-500'
                  : 'text-neutral-900 placeholder-neutral-400'
              }`}
            />

            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                className={`p-1 rounded-full hover:opacity-80 transition-opacity shrink-0 cursor-pointer ${
                  isDark ? 'text-neutral-400 hover:text-white' : 'text-neutral-500 hover:text-black'
                }`}
                title="Clear search"
                aria-label="Clear search"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>

        {/* Right side: On mobile view show only search btn at top right like other pages */}
        <div className="flex items-center gap-2">
          {onOpenSearch && (
            <button
              id="settings-mobile-search-btn"
              type="button"
              onClick={() => {
                triggerHaptic('light');
                onOpenSearch();
              }}
              aria-label="Open search menu"
              className={`md:hidden w-10 h-10 rounded-full flex items-center justify-center active:scale-95 transition-all cursor-pointer ${
                isDark
                  ? 'text-[#38a3c2] hover:text-white bg-[#151c22] hover:bg-[#1b232a] border border-[rgba(56,163,194,0.18)]'
                  : 'text-[#1a5d74] hover:text-[#124353] bg-white hover:bg-[#faf6f0] border border-[#ede4d8]'
              }`}
            >
              <Search className="w-5 h-5 stroke-[2]" />
            </button>
          )}
        </div>
      </header>

      {/* Main Settings Content List */}
      <main className="flex-1 min-h-0 max-w-2xl md:max-w-4xl lg:max-w-5xl mx-auto w-full px-5 md:px-8 pt-2 md:pt-4 pb-28 md:pb-10 overflow-y-auto overscroll-contain no-scrollbar space-y-6">
        {/* MATCHING NOTES (When search query is entered) */}
        {matchingNotes.length > 0 && (
          <section className="space-y-2.5">
            <div
              className={`text-[11px] font-bold tracking-wider uppercase px-1 flex items-center justify-between ${
                isDark ? 'text-neutral-400' : 'text-neutral-600'
              }`}
            >
              <span>Matching Notes ({matchingNotes.length})</span>
              {onOpenSearch && (
                <button
                  type="button"
                  onClick={onOpenSearch}
                  className="text-[11px] text-emerald-500 hover:underline lowercase font-medium"
                >
                  view all in search drawer
                </button>
              )}
            </div>

            <div className="grid gap-2 sm:grid-cols-2">
              {matchingNotes.map((note) => (
                <div
                  key={`settings-search-note-${note.id}`}
                  onClick={() => {
                    triggerHaptic('light');
                    if (onSelectNote) {
                      onSelectNote(note);
                    } else if (onOpenSearch) {
                      onOpenSearch();
                    }
                  }}
                  className={`p-3 rounded-xl border flex items-start gap-2.5 cursor-pointer active:scale-[0.98] transition-all ${
                    isDark
                      ? 'bg-[#141416] hover:bg-[#1a1a1d] border-neutral-800 text-neutral-200'
                      : 'bg-white hover:bg-neutral-50 border-neutral-200 text-neutral-800 shadow-xs'
                  }`}
                >
                  <FileText className="w-4 h-4 text-emerald-500 shrink-0 mt-0.5" />
                  <div className="min-w-0 flex-1">
                    <h4 className="text-xs font-semibold truncate">
                      {note.title || 'Untitled Note'}
                    </h4>
                    {note.content && (
                      <p className="text-[11px] text-neutral-500 truncate mt-0.5">
                        {note.content}
                      </p>
                    )}
                  </div>
                  <ChevronRight className="w-3.5 h-3.5 text-neutral-400 shrink-0 mt-0.5" />
                </div>
              ))}
            </div>
          </section>
        )}

        {/* Empty search results state */}
        {!hasAnyMatch && (
          <div className="py-12 flex flex-col items-center justify-center text-center space-y-3">
            <div
              className={`w-12 h-12 rounded-full flex items-center justify-center ${
                isDark ? 'bg-neutral-800 text-neutral-400' : 'bg-neutral-200 text-neutral-600'
              }`}
            >
              <Search className="w-6 h-6" />
            </div>
            <div>
              <p className="text-sm font-semibold">No results found for &ldquo;{searchQuery}&rdquo;</p>
              <p className="text-xs text-neutral-500 mt-1">
                Try searching for &ldquo;theme&rdquo;, &ldquo;keyboard&rdquo;, &ldquo;data&rdquo;, or note titles.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium cursor-pointer transition-colors ${
                isDark
                  ? 'bg-neutral-800 hover:bg-neutral-700 text-neutral-200'
                  : 'bg-neutral-200 hover:bg-neutral-300 text-neutral-800'
              }`}
            >
              Clear Search
            </button>
          </div>
        )}

        {/* SECTION 1: APPEARANCE */}
        {(matchesAppearance || matchesKeyboard) && (
          <section className="space-y-3">
            <div
              className={`text-[11px] font-bold tracking-wider uppercase px-1 ${
                isDark ? 'text-neutral-500' : 'text-neutral-500'
              }`}
            >
              GENERAL & CUSTOMIZATION
            </div>

            {/* Theme Option */}
            {matchesAppearance && (
              <div
                id="setting-appearance-card"
                onClick={() => {
                  triggerHaptic('selection');
                  setIsAppearanceDrawerOpen(true);
                }}
                role="button"
                tabIndex={0}
                className={`w-full p-4 rounded-2xl flex items-center justify-between cursor-pointer active:scale-[0.99] transition-all shadow-sm border ${
                  isDark
                    ? 'bg-[#151c22] hover:bg-[#1b232a] text-[#fbfaf7] border-[rgba(56,163,194,0.18)] hover:border-[rgba(56,163,194,0.35)]'
                    : 'bg-white hover:bg-[#faf6f0] border border-[#ede4d8] text-neutral-900'
                }`}
              >
                <div className="flex items-center gap-3.5 min-w-0 pr-2">
                  <div
                    className={`w-11 h-11 rounded-2xl flex items-center justify-center shrink-0 ${
                      isDark ? 'bg-[rgba(56,163,194,0.18)] text-[#38a3c2]' : 'bg-[#f4bebb]/30 text-[#1a5d74]'
                    }`}
                  >
                    <Palette className="w-5 h-5 stroke-[1.8]" />
                  </div>

                  <div className="min-w-0">
                    <h3 className="text-sm font-bold tracking-tight truncate leading-snug">
                      Appearance & Customization
                    </h3>
                    <p
                      className={`text-xs truncate ${
                        isDark ? 'text-neutral-400' : 'text-neutral-500'
                      }`}
                    >
                      Theme & navigation layout
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <ChevronRight
                    className={`w-4 h-4 ${
                      isDark ? 'text-neutral-500' : 'text-neutral-400'
                    }`}
                  />
                </div>
              </div>
            )}

            {/* Auto Open Keyboard Card */}
            {matchesKeyboard && (
              <div
                id="setting-auto-open-keyboard-card"
                onClick={() => {
                  triggerHaptic('selection');
                  onToggleAutoOpenKeyboard?.();
                }}
                role="button"
                tabIndex={0}
                className={`w-full p-4 rounded-2xl flex items-center justify-between cursor-pointer active:scale-[0.99] transition-all shadow-sm border ${
                  isDark
                    ? 'bg-[#151c22] hover:bg-[#1b232a] text-[#fbfaf7] border-[rgba(56,163,194,0.18)] hover:border-[rgba(56,163,194,0.35)]'
                    : 'bg-white hover:bg-[#faf6f0] border border-[#ede4d8] text-neutral-900'
                }`}
              >
                <div className="flex items-center gap-3.5 min-w-0 pr-2">
                  <div
                    className={`w-11 h-11 rounded-2xl flex items-center justify-center shrink-0 ${
                      isDark ? 'bg-[rgba(56,163,194,0.18)] text-[#38a3c2]' : 'bg-[#f4bebb]/30 text-[#1a5d74]'
                    }`}
                  >
                    <Keyboard className="w-5 h-5 stroke-[1.8]" />
                  </div>

                  <div className="min-w-0">
                    <h3 className="text-sm font-bold tracking-tight truncate leading-snug">
                      Auto Open Keyboard
                    </h3>
                    <p
                      className={`text-xs truncate ${
                        isDark ? 'text-neutral-400' : 'text-neutral-500'
                      }`}
                    >
                      Auto-open soft keyboard when focusing inputs & search
                    </p>
                  </div>
                </div>

                {/* Toggle switch with fluid spring animation matching the user screenshot */}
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
                        ? 'bg-[#1b232a] border border-[rgba(56,163,194,0.22)]'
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
            )}
          </section>
        )}

        {/* SECTION 2: DATA & STORAGE */}
        {matchesData && (
          <section>
            <div
              className={`text-[11px] font-bold tracking-wider uppercase mb-2.5 px-1 ${
                isDark ? 'text-neutral-500' : 'text-neutral-500'
              }`}
            >
              DATA & STORAGE
            </div>

            <div
              id="setting-data-card"
              onClick={() => setActiveModal('data')}
              role="button"
              tabIndex={0}
              className={`w-full p-4 rounded-2xl flex items-center justify-between cursor-pointer active:scale-[0.99] transition-all shadow-sm border ${
                isDark
                  ? 'bg-[#151c22] hover:bg-[#1b232a] text-[#fbfaf7] border-[rgba(56,163,194,0.18)] hover:border-[rgba(56,163,194,0.35)]'
                  : 'bg-white hover:bg-[#faf6f0] border border-[#ede4d8] text-neutral-900'
              }`}
            >
              <div className="flex items-center gap-3.5 min-w-0 pr-2">
                <div
                  className={`w-11 h-11 rounded-2xl flex items-center justify-center shrink-0 ${
                    isDark ? 'bg-[rgba(56,163,194,0.18)] text-[#38a3c2]' : 'bg-[#f4bebb]/30 text-[#1a5d74]'
                  }`}
                >
                  <Database className="w-5 h-5 stroke-[1.8]" />
                </div>

                <div className="min-w-0">
                  <h3 className="text-sm font-bold tracking-tight truncate leading-snug">
                    Data Management
                  </h3>
                  <p
                    className={`text-xs truncate ${
                      isDark ? 'text-neutral-400' : 'text-neutral-500'
                    }`}
                  >
                    {notes.length} note{notes.length === 1 ? '' : 's'} stored · Export, backup & clear
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <ChevronRight
                  className={`w-4 h-4 ${
                    isDark ? 'text-neutral-500' : 'text-neutral-400'
                  }`}
                />
              </div>
            </div>

            {/* Load Showcase Sample Data */}
            {onSeedSampleData && (
              <div
                id="setting-sample-data-card"
                onClick={() => {
                  triggerHaptic('success');
                  onSeedSampleData();
                  setCopiedNotification(true);
                  setTimeout(() => setCopiedNotification(false), 2500);
                }}
                role="button"
                tabIndex={0}
                className={`w-full p-4 mt-2.5 rounded-2xl flex items-center justify-between cursor-pointer active:scale-[0.99] transition-all shadow-sm ${
                  isDark
                    ? 'bg-[#141414] hover:bg-[#1a1a1a] text-white'
                    : 'bg-white hover:bg-neutral-50/90 border border-neutral-200/80 text-neutral-900'
                }`}
              >
                <div className="flex items-center gap-3.5 min-w-0 pr-2">
                  <div
                    className={`w-11 h-11 rounded-2xl flex items-center justify-center shrink-0 ${
                      isDark ? 'bg-amber-500/15 text-amber-400' : 'bg-amber-50 text-amber-600'
                    }`}
                  >
                    <Sparkles className="w-5 h-5 stroke-[1.8]" />
                  </div>

                  <div className="min-w-0">
                    <h3 className="text-sm font-bold tracking-tight truncate leading-snug">
                      Load Showcase Notes
                    </h3>
                    <p
                      className={`text-xs truncate ${
                        isDark ? 'text-neutral-400' : 'text-neutral-500'
                      }`}
                    >
                      Seed 6 realistic notes, checklists & passwords
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <span className="text-[11px] font-semibold text-amber-500">Seed</span>
                </div>
              </div>
            )}
          </section>
        )}

        {/* SECTION 3: SYSTEM & APP INFO */}
        {matchesInfo && (
          <section>
            <div
              className={`text-[11px] font-bold tracking-wider uppercase mb-2.5 px-1 ${
                isDark ? 'text-neutral-500' : 'text-neutral-500'
              }`}
            >
              SYSTEM & INFO
            </div>

            <div
              id="setting-info-card"
              onClick={() => setActiveModal('info')}
              role="button"
              tabIndex={0}
              className={`w-full p-4 rounded-2xl flex items-center justify-between cursor-pointer active:scale-[0.99] transition-all shadow-sm border ${
                isDark
                  ? 'bg-[#151c22] hover:bg-[#1b232a] text-[#fbfaf7] border-[rgba(56,163,194,0.18)] hover:border-[rgba(56,163,194,0.35)]'
                  : 'bg-white hover:bg-[#faf6f0] border border-[#ede4d8] text-neutral-900'
              }`}
            >
              <div className="flex items-center gap-3.5 min-w-0 pr-2">
                <div
                  className={`w-11 h-11 rounded-2xl flex items-center justify-center shrink-0 ${
                    isDark ? 'bg-[rgba(56,163,194,0.18)] text-[#38a3c2]' : 'bg-[#f4bebb]/30 text-[#1a5d74]'
                  }`}
                >
                  <Info className="w-5 h-5 stroke-[1.8]" />
                </div>

                <div className="min-w-0">
                  <h3 className="text-sm font-bold tracking-tight truncate leading-snug">
                    App Info
                  </h3>
                  <p
                    className={`text-xs truncate ${
                      isDark ? 'text-neutral-400' : 'text-neutral-500'
                    }`}
                  >
                    memento · Minimal offline notebook
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <span
                  className={`px-3 py-1 rounded-full text-xs font-semibold ${
                    isDark
                      ? 'bg-[#202020] text-neutral-200'
                      : 'bg-[#f0f1f4] text-neutral-700'
                  }`}
                >
                  v{appInfo.version}
                </span>
                <ChevronRight
                  className={`w-4 h-4 ${
                    isDark ? 'text-neutral-500' : 'text-neutral-400'
                  }`}
                />
              </div>
            </div>
          </section>
        )}
      </main>

      {/* Export notification toast */}
      <AnimatePresence>
        {copiedNotification && (
          <motion.div
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 10 }}
            className="fixed bottom-8 left-1/2 -translate-x-1/2 z-50 bg-emerald-600 text-white px-4 py-2.5 rounded-full text-xs font-semibold shadow-lg flex items-center gap-2"
          >
            <Check className="w-4 h-4" />
            <span>Backup downloaded successfully</span>
          </motion.div>
        )}
      </AnimatePresence>

      {/* MODAL / SHEET: Data Management */}
      <DataDrawer
        isOpen={activeModal === 'data'}
        theme={theme}
        notes={notes}
        onClose={() => setActiveModal('none')}
        onClearAllNotes={onClearAllNotes}
        onImportNotes={onImportNotes}
      />

      {/* MODAL / SHEET: App Info */}
      <AnimatePresence>
        {activeModal === 'info' && (
          <div className="fixed inset-0 z-50 flex flex-col justify-end md:justify-center md:items-center p-0 md:p-6 pointer-events-auto">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setActiveModal('none')}
              className="absolute inset-0 bg-black/60 backdrop-blur-sm"
            />
            <motion.div
              initial={isDesktop ? { opacity: 0, scale: 0.94 } : { y: '100%' }}
              animate={isDesktop ? { opacity: 1, scale: 1 } : { y: 0 }}
              exit={isDesktop ? { opacity: 0, scale: 0.94 } : { y: '100%' }}
              transition={
                isDesktop
                  ? { duration: 0.18, ease: [0.16, 1, 0.3, 1] }
                  : { duration: 0.32, ease: [0.22, 1, 0.36, 1] }
              }
              className={`relative w-full max-w-md md:max-w-lg mx-auto rounded-t-3xl md:rounded-3xl pt-3 md:pt-6 pb-6 px-5 md:px-7 shadow-2xl transition-colors border ${
                isDark ? 'bg-[#12181d] border-[rgba(56,163,194,0.25)] text-[#fbfaf7]' : 'bg-[#fcf8f2] border-[#ede4d8] text-neutral-900'
              }`}
            >
              {/* Drag indicator (mobile only) */}
              <div className="flex justify-center pb-2 md:hidden">
                <div
                  className={`w-12 h-1 rounded-full ${
                    isDark ? 'bg-[rgba(56,163,194,0.25)]' : 'bg-[#ede4d8]'
                  }`}
                />
              </div>

              {/* Header row with Close button */}
              <div className="flex items-center justify-between py-1 mb-3">
                <span
                  className={`text-[11px] font-bold tracking-wider uppercase ${
                    isDark ? 'text-neutral-500' : 'text-neutral-500'
                  }`}
                >
                  App Info
                </span>
                <button
                  id="info-drawer-close-btn"
                  type="button"
                  onClick={() => setActiveModal('none')}
                  aria-label="Close app info"
                  className={`w-8 h-8 rounded-xl border flex items-center justify-center active:scale-95 transition-all ${
                    isDark
                      ? 'border-neutral-800 bg-[#1a1a1a] text-neutral-400 hover:text-white'
                      : 'border-neutral-200 bg-white text-neutral-500 hover:text-neutral-900 hover:bg-neutral-50'
                  }`}
                >
                  <X className="w-4 h-4 stroke-[2]" />
                </button>
              </div>

              {/* Logo & Name at left, Description at right */}
              <div className="flex items-center justify-between gap-4 py-2">
                {/* Left: Logo and App Name */}
                <div className="flex items-center gap-3 shrink-0">
                  <div
                    className={`w-12 h-12 rounded-2xl flex items-center justify-center shadow-sm shrink-0 ${
                      isDark
                        ? 'bg-white text-neutral-950'
                        : 'bg-neutral-900 text-white'
                    }`}
                  >
                    <span className="text-xl font-bold tracking-tight">m</span>
                  </div>
                  <div>
                    <h4 className="text-base font-bold tracking-tight leading-tight">
                      memento
                    </h4>
                  </div>
                </div>

                {/* Right: Description */}
                <p
                  className={`text-xs text-right leading-relaxed max-w-[210px] ${
                    isDark ? 'text-neutral-400' : 'text-neutral-500'
                  }`}
                >
                  A minimal, distraction-free notebook built for swift thoughts and calm reflection.
                </p>
              </div>

              {/* Version */}
              <div
                className={`w-full mt-3 p-3.5 rounded-2xl flex items-center justify-between text-xs font-semibold ${
                  isDark ? 'bg-[#181818]' : 'bg-[#f4f5f8]'
                }`}
              >
                <span className={isDark ? 'text-neutral-400' : 'text-neutral-500'}>
                  Version
                </span>
                <span className="font-mono">{appInfo.version}</span>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Appearance Drawer Sheet */}
      <AppearanceDrawer
        isOpen={isAppearanceDrawerOpen}
        onClose={() => setIsAppearanceDrawerOpen(false)}
        theme={theme}
        onToggleTheme={onToggleTheme}
        isNavbarFloating={isNavbarFloating}
        onToggleNavbarFloating={onToggleNavbarFloating || (() => {})}
        autoOpenKeyboard={autoOpenKeyboard}
        onToggleAutoOpenKeyboard={onToggleAutoOpenKeyboard || (() => {})}
      />
    </motion.div>
  );
}
