import { useState, useRef, useEffect, useMemo, ChangeEvent, KeyboardEvent, MouseEvent, TouchEvent } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  Check,
  X,
  ChevronDown,
  BookOpen,
  KeyRound,
  ListTodo,
  Feather,
  Eye,
  EyeOff,
  Plus,
  Mic,
  MicOff,
  Image as ImageIcon,
  Radio,
  Trash2,
  Sparkles,
  Clock,
  Play,
  Pause,
  Square,
  FileText,
  CreditCard,
  Phone,
  Shield,
  FileUp,
  Download,
  PenLine,
  Hash,
  Share2,
  Tv,
  Terminal,
  Server,
  Lock,
  Bold,
  Italic,
  Heading,
  Code,
  Quote,
  List,
  Maximize2,
  Minimize2,
} from 'lucide-react';
import {
  ThemeMode,
  EntryType,
  TodoSubItem,
  NoteItem,
  VoiceNoteAttachment,
  DocumentAttachment,
  PersonalInfoField,
} from '../types';
import { useIsDesktop } from '../hooks/useIsDesktop';
import { useKeyboardOffset } from '../hooks/useKeyboardOffset';
import { parseTodoItemsFromNote } from './TodoDrawer';
import { triggerHaptic } from '../lib/capacitor';
import { ImageLightbox } from './ImageLightbox';
import { capitalizeFirstChar } from '../lib/formatters';
import {
  TODO_ICON_OPTIONS,
  detectTodoIcon,
  getTodoIconComponent,
} from '../lib/todoIcons';
import { createUniqueId, ensureUniqueTodoItems } from '../lib/noteUtils';

interface NewNoteModalProps {
  isOpen: boolean;
  theme: ThemeMode;
  autoOpenKeyboard?: boolean;
  initialType?: EntryType;
  initialDraft?: { title: string; content: string; images?: string[] } | null;
  editingNote?: NoteItem | null;
  existingNotes?: NoteItem[];
  onClose: () => void;
  onSaveNote: (
    title: string,
    content: string,
    extra?: {
      entryType?: EntryType;
      isTodo?: boolean;
      isSafe?: boolean;
      email?: string;
      service?: string;
      password?: string;
      tags?: string[];
      todoItems?: TodoSubItem[];
      todoIcon?: string;
      hasVoiceNote?: boolean;
      voiceDuration?: string;
      voiceAudioUrl?: string;
      voiceNotes?: VoiceNoteAttachment[];
      imageUrl?: string;
      images?: string[];
      documents?: DocumentAttachment[];
      personalInfo?: PersonalInfoField[];
    }
  ) => void;
  onUpdateNote?: (updatedNote: NoteItem) => void;
  onOpenDiaryDraft?: (draft: { title: string; content: string; images?: string[] }) => void;
}

const SAFE_SUGGESTED_TYPES = [
  {
    label: 'Email & Password',
    badge: 'Email',
    defaultTag: 'email',
    placeholder: 'e.g. Google, Apple, Microsoft',
    field1Label: 'EMAIL OR USERNAME',
    field1Placeholder: 'user@example.com or username',
    field2Label: 'PASSWORD',
    field2Placeholder: 'Account password',
    icon: KeyRound,
    iconDark: 'bg-indigo-500/15 text-indigo-400',
    iconLight: 'bg-indigo-50 text-indigo-600',
    badgeDark: 'bg-indigo-500/10 text-indigo-400',
    badgeLight: 'bg-indigo-50 text-indigo-700',
  },
  {
    label: 'Passkeys',
    badge: 'Auth',
    defaultTag: 'passkey',
    placeholder: 'e.g. GitHub, Google, Amazon',
    field1Label: 'ACCOUNT / USERNAME',
    field1Placeholder: 'Username or email for passkey',
    field2Label: 'PASSKEY / CREDENTIAL ID',
    field2Placeholder: 'Passkey handle or secret identifier',
    icon: Shield,
    iconDark: 'bg-emerald-500/15 text-emerald-400',
    iconLight: 'bg-emerald-50 text-emerald-600',
    badgeDark: 'bg-emerald-500/10 text-emerald-400',
    badgeLight: 'bg-emerald-50 text-emerald-700',
  },
  {
    label: 'Social Media',
    badge: 'Social',
    defaultTag: 'social',
    placeholder: 'e.g. Twitter / X, Instagram, LinkedIn',
    field1Label: 'HANDLE OR USERNAME',
    field1Placeholder: '@handle or login email',
    field2Label: 'PASSWORD',
    field2Placeholder: 'Social account password',
    icon: Share2,
    iconDark: 'bg-sky-500/15 text-sky-400',
    iconLight: 'bg-sky-50 text-sky-600',
    badgeDark: 'bg-sky-500/10 text-sky-400',
    badgeLight: 'bg-sky-50 text-sky-700',
  },
  {
    label: 'OTT & Streaming',
    badge: 'OTT',
    defaultTag: 'ott',
    placeholder: 'e.g. Netflix, Prime Video, Spotify',
    field1Label: 'ACCOUNT EMAIL OR PHONE',
    field1Placeholder: 'Subscriber email or mobile number',
    field2Label: 'PASSWORD / PROFILE PIN',
    field2Placeholder: 'Account password or profile PIN',
    icon: Tv,
    iconDark: 'bg-rose-500/15 text-rose-400',
    iconLight: 'bg-rose-50 text-rose-600',
    badgeDark: 'bg-rose-500/10 text-rose-400',
    badgeLight: 'bg-rose-50 text-rose-700',
  },
  {
    label: 'API Key & Token',
    badge: 'API',
    defaultTag: 'api',
    placeholder: 'e.g. OpenAI, Stripe, GitHub PAT',
    field1Label: 'KEY NAME / IDENTIFIER',
    field1Placeholder: 'Production, Test, or Client Key',
    field2Label: 'API KEY / SECRET TOKEN',
    field2Placeholder: 'sk-..., Bearer token, or secret key',
    icon: Terminal,
    iconDark: 'bg-amber-500/15 text-amber-400',
    iconLight: 'bg-amber-50 text-amber-600',
    badgeDark: 'bg-amber-500/10 text-amber-400',
    badgeLight: 'bg-amber-50 text-amber-700',
  },
  {
    label: 'Server & SSH',
    badge: 'Infra',
    defaultTag: 'server',
    placeholder: 'e.g. Ubuntu VPS, AWS EC2, DB Host',
    field1Label: 'HOST OR IP / USER',
    field1Placeholder: 'root@192.168.1.1 or server host',
    field2Label: 'SSH KEY / ROOT PASSWORD',
    field2Placeholder: 'Private key or root password',
    icon: Server,
    iconDark: 'bg-purple-500/15 text-purple-400',
    iconLight: 'bg-purple-50 text-purple-600',
    badgeDark: 'bg-purple-500/10 text-purple-400',
    badgeLight: 'bg-purple-50 text-purple-700',
  },
  {
    label: 'Banking & PIN',
    badge: 'Finance',
    defaultTag: 'finance',
    placeholder: 'e.g. Chase Bank, HDFC NetBanking',
    field1Label: 'CUSTOMER ID / USERNAME',
    field1Placeholder: 'Customer ID or user ID',
    field2Label: 'IPIN / NETBANKING PASSWORD',
    field2Placeholder: 'Login password or transaction PIN',
    icon: CreditCard,
    iconDark: 'bg-teal-500/15 text-teal-400',
    iconLight: 'bg-teal-50 text-teal-600',
    badgeDark: 'bg-teal-500/10 text-teal-400',
    badgeLight: 'bg-teal-50 text-teal-700',
  },
  {
    label: 'Crypto & Wallet',
    badge: 'Crypto',
    defaultTag: 'crypto',
    placeholder: 'e.g. MetaMask, Phantom Seed Phrase',
    field1Label: 'WALLET ADDRESS / ACCOUNT',
    field1Placeholder: '0x... or public wallet address',
    field2Label: 'SEED PHRASE / PRIVATE KEY',
    field2Placeholder: 'Secret recovery phrase or private key',
    icon: Lock,
    iconDark: 'bg-amber-500/15 text-amber-400',
    iconLight: 'bg-amber-50 text-amber-600',
    badgeDark: 'bg-amber-500/10 text-amber-400',
    badgeLight: 'bg-amber-50 text-amber-700',
  },
];

const QUICK_SAFE_TAGS = [
  'social',
  'ott',
  'api',
  'email',
  'passkey',
  'finance',
  'crypto',
  'server',
  'work',
  'personal',
];

const SAFE_TYPE_KEYWORDS: { tag: string; keywords: string[] }[] = [
  {
    tag: 'ott',
    keywords: [
      'netflix', 'prime', 'amazon prime', 'hulu', 'disney', 'disney+', 'hbo', 'max',
      'spotify', 'youtube', 'yt', 'apple tv', 'peacock', 'paramount', 'paramount+',
      'crunchyroll', 'twitch', 'hotstar', 'jio', 'sonyliv', 'zee5', 'tidal', 'deezer',
      'audible', 'streaming', 'stream', 'movie', 'cinema', 'ott', 'showtime', 'mubi',
      'viki', 'discovery', 'roku',
    ],
  },
  {
    tag: 'social',
    keywords: [
      'twitter', 'x.com', 'instagram', 'insta', 'ig', 'facebook', 'fb', 'linkedin',
      'reddit', 'tiktok', 'snapchat', 'snap', 'discord', 'pinterest', 'threads',
      'tumblr', 'mastodon', 'bluesky', 'telegram', 'whatsapp', 'wechat', 'signal',
      'social', 'messenger', 'quora', 'medium',
    ],
  },
  {
    tag: 'api',
    keywords: [
      'api', 'token', 'openai', 'chatgpt', 'gpt', 'anthropic', 'claude', 'stripe',
      'github pat', 'gitlab', 'huggingface', 'replicate', 'cohere', 'perplexity',
      'deepseek', 'gemini', 'groq', 'aws', 'amazon web', 'azure', 'gcp', 'google cloud',
      'sendgrid', 'twilio', 'resend', 'supabase', 'postman', 'rapidapi', 'firebase',
      'vercel', 'cloudflare', 'secret', 'bearer', 'webhook', 'elevenlabs', 'midjourney',
    ],
  },
  {
    tag: 'email',
    keywords: [
      'email', 'mail', 'gmail', 'google', 'yahoo', 'outlook', 'hotmail', 'proton',
      'protonmail', 'icloud', 'zoho', 'fastmail', 'aol', 'yandex', 'tutanota',
      'inbox', 'mailbox', 'exchange',
    ],
  },
  {
    tag: 'passkey',
    keywords: [
      'passkey', 'webauthn', 'yubikey', 'fido', 'fido2', 'security key', 'hardware key',
      'auth key', 'biometric',
    ],
  },
  {
    tag: 'server',
    keywords: [
      'server', 'ssh', 'vps', 'ec2', 'droplet', 'linode', 'digitalocean', 'hetzner',
      'ovh', 'root', 'ubuntu', 'debian', 'centos', 'arch', 'linux', 'bastion', 'database',
      'db', 'mysql', 'postgres', 'postgresql', 'mongodb', 'mongo', 'redis', 'portainer',
      'docker', 'k8s', 'kubernetes', 'nginx', 'apache', 'cpanel', 'plesk', 'proxmox',
      'vps host', 'dedicated', 'ssh key',
    ],
  },
  {
    tag: 'finance',
    keywords: [
      'bank', 'banking', 'netbanking', 'paypal', 'chase', 'wells fargo', 'bofa',
      'bank of america', 'citi', 'citibank', 'barclays', 'hsbc', 'hdfc', 'icici',
      'sbi', 'axis', 'revolut', 'wise', 'monzo', 'klarna', 'credit card', 'debit card',
      'atm', 'pin', 'fidelity', 'vanguard', 'robinhood', 'zerodha', 'groww',
      'angelone', 'upstox', 'schwab', 'charles schwab', 'amex', 'american express',
      'mastercard', 'visa', 'tax', 'loan', 'mortgage',
    ],
  },
  {
    tag: 'crypto',
    keywords: [
      'crypto', 'bitcoin', 'btc', 'ethereum', 'eth', 'solana', 'sol', 'metamask',
      'phantom', 'binance', 'coinbase', 'kraken', 'kucoin', 'bybit', 'okx', 'ledger',
      'trezor', 'trust wallet', 'seed phrase', 'seed', 'mnemonic', 'wallet', 'polygon',
      'matic', 'doge', 'cardano', 'ada', 'ripple', 'xrp', 'uniswap', 'pancake',
    ],
  },
];

function predictSafeType(title: string): string | null {
  const clean = title.toLowerCase().trim();
  if (!clean || clean.length < 2) return null;

  for (const item of SAFE_TYPE_KEYWORDS) {
    for (const kw of item.keywords) {
      if (clean === kw) return item.tag;
      if (kw.includes(' ') || kw.includes('+') || kw.includes('.')) {
        if (clean.includes(kw)) return item.tag;
      } else {
        const regex = new RegExp(`(^|\\b|\\s|_|-)${kw}(\\b|\\s|_|-|$)`, 'i');
        if (regex.test(clean) || (kw.length >= 4 && clean.includes(kw))) {
          return item.tag;
        }
      }
    }
  }
  return null;
}

// Fallback audio tone generator in case microphone is blocked in restricted browser iframes
function createSampleAudioBlob(): Blob {
  const sampleRate = 44100;
  const duration = 2.5;
  const numSamples = Math.floor(sampleRate * duration);
  const buffer = new ArrayBuffer(44 + numSamples * 2);
  const view = new DataView(buffer);

  const writeString = (offset: number, string: string) => {
    for (let i = 0; i < string.length; i++) {
      view.setUint8(offset + i, string.charCodeAt(i));
    }
  };

  writeString(0, 'RIFF');
  view.setUint32(4, 36 + numSamples * 2, true);
  writeString(8, 'WAVE');
  writeString(12, 'fmt ');
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true); // PCM
  view.setUint16(22, 1, true); // Mono
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * 2, true);
  view.setUint16(32, 2, true);
  view.setUint16(34, 16, true);
  writeString(36, 'data');
  view.setUint32(40, numSamples * 2, true);

  for (let i = 0; i < numSamples; i++) {
    const t = i / sampleRate;
    const freq = 460 + Math.sin(t * 8) * 90;
    const decay = Math.exp(-t * 0.9);
    const sample = Math.sin(2 * Math.PI * freq * t) * decay * 0.35;
    const s = Math.max(-1, Math.min(1, sample));
    view.setInt16(44 + i * 2, s < 0 ? s * 0x8000 : s * 0x7fff, true);
  }

  return new Blob([buffer], { type: 'audio/wav' });
}

const generateTodoId = () => createUniqueId('todo');

const sanitizeEntryType = (t: unknown): EntryType => {
  if (t === 'notes' || t === 'diary' || t === 'passwords' || t === 'todo') {
    return t;
  }
  return 'notes';
};

const renderInlineMarkdown = (line: string, isDark: boolean) => {
  const parts = line.split(/(\*\*[^*]+\*\*|\*[^*]+\*|`[^`]+`|==[^=]+==)/g);
  return parts.map((part, idx) => {
    if (part.startsWith('**') && part.endsWith('**') && part.length > 4) {
      return <strong key={idx} className="font-semibold">{part.slice(2, -2)}</strong>;
    }
    if (part.startsWith('*') && part.endsWith('*') && part.length > 2) {
      return <em key={idx} className="italic">{part.slice(1, -1)}</em>;
    }
    if (part.startsWith('`') && part.endsWith('`') && part.length > 2) {
      return (
        <code
          key={idx}
          className={`px-1.5 py-0.5 rounded text-[12px] font-mono ${
            isDark ? 'bg-white/10 text-sky-300' : 'bg-neutral-200/70 text-sky-700'
          }`}
        >
          {part.slice(1, -1)}
        </code>
      );
    }
    if (part.startsWith('==') && part.endsWith('==') && part.length > 4) {
      return (
        <mark
          key={idx}
          className={`px-1 rounded ${
            isDark ? 'bg-amber-400/25 text-amber-200' : 'bg-amber-200/80 text-neutral-900'
          }`}
        >
          {part.slice(2, -2)}
        </mark>
      );
    }
    return <span key={idx}>{part}</span>;
  });
};

export function NewNoteModal({
  isOpen,
  theme,
  autoOpenKeyboard = false,
  initialType = 'notes',
  initialDraft = null,
  editingNote,
  existingNotes = [],
  onClose,
  onSaveNote,
  onUpdateNote,
  onOpenDiaryDraft,
}: NewNoteModalProps) {
  const isDark = theme === 'dark';

  // Controls whether the drawer opens low (compact) or expanded tall
  const [isExpanded, setIsExpanded] = useState(false);
  const [isMarkdownPreview, setIsMarkdownPreview] = useState(false);
  const dragStartYRef = useRef<number | null>(null);

  // Entry type state (notes, diary, passwords, todo)
  const [entryType, setEntryType] = useState<EntryType>(() => sanitizeEntryType(initialType));

  // General fields
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');

  // Linked existing note (when user chooses an existing note/list from title suggestions)
  const [linkedExistingNote, setLinkedExistingNote] = useState<NoteItem | null>(editingNote || null);
  const [showTitleSuggestions, setShowTitleSuggestions] = useState(false);

  // Password / Key specific fields
  const [serviceName, setServiceName] = useState('');
  const [emailUsername, setEmailUsername] = useState('');
  const [passwordValue, setPasswordValue] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [secretNotes, setSecretNotes] = useState('');
  const [showSecretNotes, setShowSecretNotes] = useState(false);

  // Todo specific fields
  const [todoItems, setTodoItems] = useState<TodoSubItem[]>([]);
  const [newTodoInput, setNewTodoInput] = useState('');

  // Bottom attachments & floating sub-menu
  const [isPlusMenuOpen, setIsPlusMenuOpen] = useState(false);
  const [attachedImages, setAttachedImages] = useState<string[]>([]);
  const [attachedDocs, setAttachedDocs] = useState<DocumentAttachment[]>([]);
  const [personalInfoFields, setPersonalInfoFields] = useState<PersonalInfoField[]>([]);
  const [safeSection, setSafeSection] = useState<'ids' | 'credentials'>('ids');

  // Safe / Passkey tags and suggested types menu
  const [safeTags, setSafeTags] = useState<string[]>([]);
  const [showSafeTypeMenu, setShowSafeTypeMenu] = useState(false);
  const [showTagPicker, setShowTagPicker] = useState(false);
  const [customTagInput, setCustomTagInput] = useState('');
  const [safePlaceholder, setSafePlaceholder] = useState('e.g. Google, GitHub, Netflix');
  const [field1Label, setField1Label] = useState('EMAIL OR USERNAME');
  const [field1Placeholder, setField1Placeholder] = useState('user@example.com or username');
  const [field2Label, setField2Label] = useState('PASSWORD / KEY');
  const [field2Placeholder, setField2Placeholder] = useState('Secret key or password');

  const toggleSafeTag = (rawTag: string) => {
    const cleanTag = rawTag.trim().toLowerCase().replace(/^#+/, '');
    if (!cleanTag) return;
    triggerHaptic('light');
    lastAutoPredictedTag.current = null;
    setSafeTags((prev) => {
      if (prev.includes(cleanTag)) {
        return prev.filter((t) => t !== cleanTag);
      } else {
        const matchingPreset = SAFE_SUGGESTED_TYPES.find((p) => p.defaultTag === cleanTag);
        if (matchingPreset) {
          setField1Label(matchingPreset.field1Label);
          setField1Placeholder(matchingPreset.field1Placeholder);
          setField2Label(matchingPreset.field2Label);
          setField2Placeholder(matchingPreset.field2Placeholder);
          setSafePlaceholder(matchingPreset.placeholder);
        }
        return [...prev, cleanTag];
      }
    });
  };

  const handleAddCustomTag = () => {
    const cleanTag = customTagInput.trim().toLowerCase().replace(/^#+/, '');
    if (cleanTag) {
      toggleSafeTag(cleanTag);
      setCustomTagInput('');
    }
  };

  const lastAutoPredictedTag = useRef<string | null>(null);

  const handleSafeTitleChange = (val: string) => {
    setServiceName(val);

    const predictedTag = predictSafeType(val);
    if (predictedTag) {
      const matchingPreset = SAFE_SUGGESTED_TYPES.find((p) => p.defaultTag === predictedTag);
      if (matchingPreset) {
        setField1Label(matchingPreset.field1Label);
        setField1Placeholder(matchingPreset.field1Placeholder);
        setField2Label(matchingPreset.field2Label);
        setField2Placeholder(matchingPreset.field2Placeholder);
        setSafePlaceholder(matchingPreset.placeholder);

        setSafeTags((prev) => {
          let updated = [...prev];
          if (lastAutoPredictedTag.current && lastAutoPredictedTag.current !== predictedTag) {
            updated = updated.filter((t) => t !== lastAutoPredictedTag.current);
          }
          if (!updated.includes(predictedTag)) {
            updated.push(predictedTag);
          }
          return updated;
        });
        lastAutoPredictedTag.current = predictedTag;
      }
    } else if (!val.trim()) {
      setSafeTags([]);
      lastAutoPredictedTag.current = null;
      setField1Label('EMAIL OR USERNAME');
      setField1Placeholder('user@example.com or username');
      setField2Label('PASSWORD / KEY');
      setField2Placeholder('Secret key or password');
      setSafePlaceholder('e.g. Google, GitHub, Netflix');
    }
  };

  // Voice recording & playback state (inside '+' sub-menu)
  const [isRecordingAudio, setIsRecordingAudio] = useState(false);
  const [recordingDuration, setRecordingDuration] = useState(0);
  const [hasVoiceNote, setHasVoiceNote] = useState(false);
  const [voiceNotes, setVoiceNotes] = useState<VoiceNoteAttachment[]>([]);
  const [activePlayingId, setActivePlayingId] = useState<string | null>(null);
  const [playbackTime, setPlaybackTime] = useState(0);

  // Speech-to-text dictation state (floating pill mic button)
  const [isListeningSpeech, setIsListeningSpeech] = useState(false);
  const [speechNotice, setSpeechNotice] = useState<string | null>(null);

  // Todo list icon option (at the right of title)
  const [todoIcon, setTodoIcon] = useState<string>('list');
  const [isCustomTodoIconSelected, setIsCustomTodoIconSelected] = useState(false);
  const [showTodoIconPicker, setShowTodoIconPicker] = useState(false);

  // Markdown formatting helper
  const insertMarkdown = (prefix: string, suffix: string = '') => {
    triggerHaptic('light');
    const textarea = contentTextareaRef.current;
    if (!textarea) return;

    const start = textarea.selectionStart;
    const end = textarea.selectionEnd;
    const selectedText = content.substring(start, end);
    const replacement = `${prefix}${selectedText || 'text'}${suffix}`;
    const nextContent = content.substring(0, start) + replacement + content.substring(end);
    setContent(nextContent);

    setTimeout(() => {
      textarea.focus();
      const newCursor = start + prefix.length + (selectedText ? selectedText.length : 4);
      textarea.setSelectionRange(newCursor, newCursor);
    }, 20);
  };

  // Live text metrics
  const wordCount = useMemo(() => {
    const trimmed = content.trim();
    return trimmed ? trimmed.split(/\s+/).length : 0;
  }, [content]);

  const charCount = content.length;
  const readTimeMin = Math.max(1, Math.ceil(wordCount / 200));

  // Password strength evaluator
  const passwordStrength = useMemo(() => {
    if (!passwordValue) return { label: 'Empty', score: 0, color: 'text-neutral-500', barColor: 'bg-neutral-600' };
    let score = 0;
    if (passwordValue.length >= 8) score += 1;
    if (passwordValue.length >= 14) score += 1;
    if (/[A-Z]/.test(passwordValue) && /[a-z]/.test(passwordValue)) score += 1;
    if (/[0-9]/.test(passwordValue)) score += 1;
    if (/[^A-Za-z0-9]/.test(passwordValue)) score += 1;

    if (score <= 2) return { label: 'Weak', score: 25, color: 'text-rose-500', barColor: 'bg-rose-500' };
    if (score === 3) return { label: 'Fair', score: 50, color: 'text-amber-500', barColor: 'bg-amber-500' };
    if (score === 4) return { label: 'Strong', score: 75, color: 'text-emerald-500', barColor: 'bg-emerald-500' };
    return { label: 'Bulletproof', score: 100, color: 'text-emerald-400', barColor: 'bg-emerald-400' };
  }, [passwordValue]);
  const todoIconPickerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!showTodoIconPicker) return;
    const handleOutsideClick = (e: MouseEvent | TouchEvent) => {
      if (todoIconPickerRef.current && !todoIconPickerRef.current.contains(e.target as Node)) {
        setShowTodoIconPicker(false);
      }
    };
    document.addEventListener('mousedown', handleOutsideClick);
    document.addEventListener('touchstart', handleOutsideClick);
    return () => {
      document.removeEventListener('mousedown', handleOutsideClick);
      document.removeEventListener('touchstart', handleOutsideClick);
    };
  }, [showTodoIconPicker]);

  const titleInputRef = useRef<HTMLInputElement>(null);
  const lastTitleClickTimeRef = useRef<number>(0);
  const lastTitleTouchTimeRef = useRef<number>(0);

  // Double click / double tap on title bar toggles existing notes / lists suggestions:
  // "once to show, twice to disappear then again one show then dis, got it"
  const handleTitleBarClick = (e: MouseEvent) => {
    if ((e.target as HTMLElement)?.closest('button')) return;
    const now = Date.now();
    const timeDiff = now - lastTitleClickTimeRef.current;
    lastTitleClickTimeRef.current = now;

    if (timeDiff > 0 && timeDiff < 380) {
      triggerHaptic('light');
      setShowTitleSuggestions((prev) => !prev);
    } else {
      if (!showTitleSuggestions) {
        setShowTitleSuggestions(true);
      }
    }
  };

  const handleTitleBarDoubleClick = (e: MouseEvent) => {
    if ((e.target as HTMLElement)?.closest('button')) return;
    e.stopPropagation();
    triggerHaptic('light');
    setShowTitleSuggestions((prev) => !prev);
  };

  const handleTitleBarTouchEnd = (e: TouchEvent) => {
    if ((e.target as HTMLElement)?.closest('button')) return;
    const now = Date.now();
    const timeDiff = now - lastTitleTouchTimeRef.current;
    lastTitleTouchTimeRef.current = now;

    if (timeDiff > 0 && timeDiff < 380) {
      triggerHaptic('light');
      setShowTitleSuggestions((prev) => !prev);
    } else {
      if (!showTitleSuggestions) {
        setShowTitleSuggestions(true);
      }
    }
  };

  const contentTextareaRef = useRef<HTMLTextAreaElement>(null);
  const todoFloatingInputRef = useRef<HTMLInputElement>(null);
  const plusMenuRef = useRef<HTMLDivElement>(null);
  const plusBtnRef = useRef<HTMLButtonElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const docInputRef = useRef<HTMLInputElement>(null);

  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioStreamRef = useRef<MediaStream | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);
  const recordingIntervalRef = useRef<any>(null);
  const recordingStartTimeRef = useRef<number>(0);
  const audioPlayerRef = useRef<HTMLAudioElement | null>(null);
  const recognitionRef = useRef<any>(null);

  // Close on Escape key press
  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: globalThis.KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  // Reset or initialize when opened
  useEffect(() => {
    if (isOpen) {
      if (initialType === 'diary' && onOpenDiaryDraft && !editingNote) {
        onOpenDiaryDraft({ title: '', content: '', images: [] });
        onClose();
        return;
      }
      if (editingNote) {
        const determinedType: EntryType =
          editingNote.entryType ||
          (editingNote.isTodo
            ? 'todo'
            : editingNote.isSafe || editingNote.isVault
            ? 'passwords'
            : 'notes');
        setEntryType(determinedType);
        setTitle(editingNote.title || '');
        setContent(editingNote.content || '');
        setServiceName(editingNote.service || editingNote.title || '');
        setEmailUsername(editingNote.email || '');
        setPasswordValue(editingNote.password || '');

        let parsedSecretNotes = '';
        if (editingNote.content && (determinedType === 'passwords' || editingNote.isSafe)) {
          const lines = editingNote.content.split('\n');
          for (const line of lines) {
            if (!editingNote.email && line.startsWith('Email/Username: ')) {
              setEmailUsername(line.replace('Email/Username: ', '').trim());
            } else if (!editingNote.password && line.startsWith('Password: ')) {
              setPasswordValue(line.replace('Password: ', '').trim());
            } else if (line.startsWith('Notes: ')) {
              const n = line.replace('Notes: ', '').trim();
              parsedSecretNotes = parsedSecretNotes ? `${parsedSecretNotes}\n${n}` : n;
            } else if (!line.startsWith('Email/Username: ') && !line.startsWith('Password: ')) {
              const trimmed = line.trim();
              if (trimmed && trimmed !== editingNote.email) {
                parsedSecretNotes = parsedSecretNotes ? `${parsedSecretNotes}\n${trimmed}` : trimmed;
              }
            }
          }
        }
        setSecretNotes(parsedSecretNotes);
        setShowSecretNotes(!!parsedSecretNotes);
        setShowPassword(false);

        if (editingNote.todoItems && editingNote.todoItems.length > 0) {
          const seenIds = new Set<string>();
          const sanitized = editingNote.todoItems.map((item, idx) => {
            let itemId = item.id ? String(item.id).trim() : `todo-item-${idx}`;
            if (!itemId || seenIds.has(itemId)) {
              itemId = `todo-item-${idx}-${seenIds.size}-${Math.random().toString(36).substring(2, 6)}`;
            }
            seenIds.add(itemId);
            return { ...item, id: itemId };
          });
          setTodoItems(sanitized);
        } else if (editingNote.isTodo || determinedType === 'todo') {
          setTodoItems(parseTodoItemsFromNote(editingNote));
        } else {
          setTodoItems([]);
        }

        // Initialize voice notes
        if (editingNote.voiceNotes && editingNote.voiceNotes.length > 0) {
          setVoiceNotes(editingNote.voiceNotes);
          setHasVoiceNote(true);
        } else if (editingNote.voiceAudioUrl || editingNote.hasVoiceNote) {
          setVoiceNotes([
            {
              id: 'vn-init',
              audioUrl: editingNote.voiceAudioUrl || '',
              duration: editingNote.voiceDuration || '0:15',
              name: 'Voice Note 1',
            },
          ]);
          setHasVoiceNote(true);
        } else {
          setVoiceNotes([]);
          setHasVoiceNote(false);
        }

        // Initialize images
        if (editingNote.images && editingNote.images.length > 0) {
          setAttachedImages(editingNote.images);
        } else if (editingNote.imageUrl) {
          setAttachedImages([editingNote.imageUrl]);
        } else {
          setAttachedImages([]);
        }

        // Initialize documents
        if (editingNote.documents && editingNote.documents.length > 0) {
          setAttachedDocs(editingNote.documents);
        } else {
          setAttachedDocs([]);
        }

        // Initialize personal info
        if (editingNote.personalInfo && editingNote.personalInfo.length > 0) {
          setPersonalInfoFields(editingNote.personalInfo);
          setSafeSection('ids');
        } else if (editingNote.content && (determinedType === 'passwords' || editingNote.isSafe)) {
          const lines = editingNote.content.split('\n');
          const extracted: PersonalInfoField[] = [];
          for (const line of lines) {
            const lower = line.toLowerCase();
            if (lower.startsWith('aadhaar:') || lower.startsWith('aadhaar number:')) {
              extracted.push({
                id: createUniqueId('pi'),
                label: 'Aadhaar Number',
                value: line.split(':')[1]?.trim() || '',
                isMasked: true,
              });
            } else if (lower.startsWith('pan card:') || lower.startsWith('pan:')) {
              extracted.push({
                id: createUniqueId('pi'),
                label: 'PAN Card Number',
                value: line.split(':')[1]?.trim() || '',
                isMasked: false,
              });
            } else if (lower.startsWith('phone:') || lower.startsWith('mobile:')) {
              extracted.push({
                id: createUniqueId('pi'),
                label: 'Phone Number',
                value: line.split(':')[1]?.trim() || '',
                isMasked: false,
              });
            }
          }
          setPersonalInfoFields(extracted);
          if (extracted.length > 0) {
            setSafeSection('ids');
          } else if (editingNote.password || editingNote.email) {
            setSafeSection('credentials');
          }
        } else {
          setPersonalInfoFields([]);
          if (editingNote.password || editingNote.email) {
            setSafeSection('credentials');
          }
        }
        setSafeTags(editingNote.tags || []);
      } else {
        const nextType = sanitizeEntryType(initialType);
        setEntryType(nextType);
        setTitle(initialDraft?.title || '');
        setContent(initialDraft?.content || '');
        setServiceName(initialDraft?.title || '');
        setEmailUsername('');
        setPasswordValue('');
        setSecretNotes(initialDraft?.content || '');
        setShowSecretNotes(!!initialDraft?.content);
        setShowPassword(false);
        if (nextType === 'todo' && initialDraft?.content?.trim()) {
          const parsedLines = initialDraft.content
            .split('\n')
            .map((line) => line.replace(/^\s*[-*]\s+/, '').trim())
            .filter(Boolean)
            .map((text) => ({
              id: generateTodoId(),
              text,
              completed: false,
            }));
          setTodoItems(parsedLines);
        } else {
          setTodoItems([]);
        }
        setHasVoiceNote(false);
        setVoiceNotes([]);
        setAttachedImages(initialDraft?.images || []);
        setAttachedDocs([]);
        setPersonalInfoFields([]);
        setSafeSection('ids');
        setSafeTags([]);
      }
      setIsMarkdownPreview(false);

      setLinkedExistingNote(editingNote || null);
      setShowTitleSuggestions(false);
      setShowSafeTypeMenu(false);
      setShowTagPicker(false);
      setCustomTagInput('');
      lastAutoPredictedTag.current = null;
      if (editingNote?.tags && editingNote.tags.length > 0) {
        const matchingPreset = SAFE_SUGGESTED_TYPES.find((p) => editingNote.tags?.includes(p.defaultTag));
        if (matchingPreset) {
          setField1Label(matchingPreset.field1Label);
          setField1Placeholder(matchingPreset.field1Placeholder);
          setField2Label(matchingPreset.field2Label);
          setField2Placeholder(matchingPreset.field2Placeholder);
          setSafePlaceholder(matchingPreset.placeholder);
        } else {
          setField1Label('EMAIL OR USERNAME');
          setField1Placeholder('user@example.com or username');
          setField2Label('PASSWORD / KEY');
          setField2Placeholder('Secret key or password');
          setSafePlaceholder('e.g. Google, GitHub, Netflix');
        }
      } else {
        setField1Label('EMAIL OR USERNAME');
        setField1Placeholder('user@example.com or username');
        setField2Label('PASSWORD / KEY');
        setField2Placeholder('Secret key or password');
        setSafePlaceholder('e.g. Google, GitHub, Netflix');
      }
      setNewTodoInput('');
      setIsPlusMenuOpen(false);
      setIsRecordingAudio(false);
      setRecordingDuration(0);
      setIsListeningSpeech(false);
      setSpeechNotice(null);
      if (audioPlayerRef.current) {
        audioPlayerRef.current.pause();
        audioPlayerRef.current = null;
      }
      setActivePlayingId(null);
      setPlaybackTime(0);

      if (editingNote?.todoIcon) {
        setTodoIcon(editingNote.todoIcon);
        setIsCustomTodoIconSelected(true);
      } else {
        setTodoIcon(detectTodoIcon(editingNote?.title || ''));
        setIsCustomTodoIconSelected(false);
      }
      setShowTodoIconPicker(false);

      if (autoOpenKeyboard) {
        // Trigger focus promptly with preventScroll so keyboard opens smoothly together with the drawer sheet
        const focusTimer = setTimeout(() => {
          if (initialType === 'todo' && editingNote?.title) {
            todoFloatingInputRef.current?.focus({ preventScroll: true });
          } else {
            titleInputRef.current?.focus({ preventScroll: true });
          }
        }, 40);
        return () => clearTimeout(focusTimer);
      }
    }
  }, [isOpen, editingNote, initialType, autoOpenKeyboard]);

  // Always reset drawer to low compact mode when opened
  useEffect(() => {
    if (isOpen) {
      setIsExpanded(false);
    }
  }, [isOpen]);

  // Dynamically auto-grow content textarea as user writes notes, allowing drawer to increase its length
  useEffect(() => {
    if (contentTextareaRef.current) {
      contentTextareaRef.current.style.height = 'auto';
      const minH = isExpanded ? 260 : 68;
      const maxH = isExpanded ? 520 : 180;
      const targetHeight = Math.min(
        Math.max(contentTextareaRef.current.scrollHeight, minH),
        maxH
      );
      contentTextareaRef.current.style.height = `${targetHeight}px`;
    }
  }, [content, isExpanded, entryType, isOpen]);

  // Existing notes matching currently typed title or recent items for suggestion
  const matchingExistingNotes = useMemo(() => {
    if (!existingNotes || existingNotes.length === 0) return [];

    const currentNoteId = linkedExistingNote?.id || editingNote?.id;

    // Filter notes that correspond to current entryType
    const relevant = existingNotes.filter((n) => {
      if (!n || !n.title) return false;
      if (currentNoteId && n.id === currentNoteId) return false;

      if (entryType === 'todo') {
        return n.isTodo || n.entryType === 'todo' || (n.todoItems && n.todoItems.length > 0);
      }
      if (entryType === 'passwords') {
        return n.isSafe || n.isVault || n.entryType === 'passwords';
      }
      if (entryType === 'diary') {
        return n.entryType === 'diary';
      }
      return !n.isTodo && !n.isSafe;
    });

    const query = title.trim().toLowerCase();
    if (!query) {
      // Return recent existing items
      return relevant.slice(0, 4);
    }

    return relevant
      .filter((n) => n.title.toLowerCase().includes(query))
      .slice(0, 5);
  }, [existingNotes, title, entryType, linkedExistingNote, editingNote]);

  const isSuggestionsActive =
    !linkedExistingNote && showTitleSuggestions && matchingExistingNotes.length > 0;

  const handleSelectExistingNote = (note: NoteItem) => {
    triggerHaptic('selection');
    setLinkedExistingNote(note);
    setTitle(note.title);

    if (entryType === 'todo' || note.isTodo) {
      const existingItems = parseTodoItemsFromNote(note);
      // Merge with any items the user already typed into the modal so nothing is lost
      const existingTexts = new Set(existingItems.map((it) => it.text.trim().toLowerCase()));
      const unmerged = todoItems.filter(
        (it) => !existingTexts.has(it.text.trim().toLowerCase())
      );
      setTodoItems(ensureUniqueTodoItems([...existingItems, ...unmerged], note.id));
    } else {
      if (note.content && !content) {
        setContent(note.content);
      }
    }

    setShowTitleSuggestions(false);

    // Focus floating task input if in todo mode, or content input in other modes
    setTimeout(() => {
      if (entryType === 'todo') {
        todoFloatingInputRef.current?.focus();
      } else {
        contentTextareaRef.current?.focus();
      }
    }, 120);
  };

  const handleUnlinkExistingNote = () => {
    triggerHaptic('selection');
    setLinkedExistingNote(null);
    setShowTitleSuggestions(false);
  };

  // Cleanup audio, recording & speech on unmount
  useEffect(() => {
    return () => {
      if (audioPlayerRef.current) {
        audioPlayerRef.current.pause();
        audioPlayerRef.current = null;
      }
      if (audioStreamRef.current) {
        audioStreamRef.current.getTracks().forEach((track) => track.stop());
      }
      if (recordingIntervalRef.current) {
        clearInterval(recordingIntervalRef.current);
      }
      if (recognitionRef.current) {
        try {
          recognitionRef.current.stop();
        } catch (e) {}
      }
    };
  }, []);

  // Click outside listener for plus menu
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (
        plusMenuRef.current &&
        !plusMenuRef.current.contains(e.target as Node) &&
        plusBtnRef.current &&
        !plusBtnRef.current.contains(e.target as Node)
      ) {
        setIsPlusMenuOpen(false);
      }
    };
    if (isOpen) {
      document.addEventListener('mousedown', handleClickOutside);
    }
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [isOpen]);

  const typeConfig: Record<
    EntryType,
    {
      label: string;
      icon: typeof BookOpen;
      placeholder: string;
      desc: string;
      getBgClass: (isDark: boolean) => string;
    }
  > = {
    notes: {
      label: 'Note',
      icon: Feather,
      placeholder: 'Standard scratchpad',
      desc: 'Simple note',
      getBgClass: (dark) => (dark ? 'bg-sky-500/15 text-sky-400' : 'bg-sky-50 text-sky-600'),
    },
    diary: {
      label: 'Diary',
      icon: BookOpen,
      placeholder: 'Diary reflections & notes',
      desc: 'Journaling & reflections',
      getBgClass: (dark) => (dark ? 'bg-purple-500/15 text-purple-400' : 'bg-purple-50 text-purple-600'),
    },
    passwords: {
      label: 'Safe',
      icon: Shield,
      placeholder: 'Store logins, secrets & keys',
      desc: 'Personal details, email & key',
      getBgClass: (dark) => (dark ? 'bg-amber-500/15 text-amber-400' : 'bg-amber-50 text-amber-600'),
    },
    todo: {
      label: 'Todo',
      icon: ListTodo,
      placeholder: 'Tasks & checklist items',
      desc: 'Interactive action list',
      getBgClass: (dark) => (dark ? 'bg-emerald-500/15 text-emerald-400' : 'bg-emerald-50 text-emerald-600'),
    },
  };

  const handleAddTodoItem = () => {
    if (newTodoInput.trim()) {
      setTodoItems((prev) => [
        ...prev,
        {
          id: generateTodoId(),
          text: newTodoInput.trim(),
          completed: false,
        },
      ]);
      setNewTodoInput('');
      triggerHaptic('selection');
      setTimeout(() => {
        todoFloatingInputRef.current?.focus();
      }, 50);
    }
  };

  const handleToggleTodoItem = (id: string) => {
    setTodoItems((prev) =>
      prev.map((item) =>
        item.id === id ? { ...item, completed: !item.completed } : item
      )
    );
  };

  const handleDeleteTodoItem = (id: string) => {
    setTodoItems((prev) => prev.filter((item) => item.id !== id));
  };

  const handleImageFilesChange = (e: ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (files && files.length > 0) {
      const fileList = Array.from(files);
      let loadedCount = 0;
      const newImages: string[] = [];

      fileList.forEach((file: File) => {
        const reader = new FileReader();
        reader.onload = (event) => {
          if (event.target?.result) {
            newImages.push(event.target.result as string);
          }
          loadedCount++;
          if (loadedCount === fileList.length) {
            setAttachedImages((prev) => [...prev, ...newImages]);
            triggerHaptic('success');
          }
        };
        reader.readAsDataURL(file);
      });
      // Reset input value so user can pick the same file again if desired
      e.target.value = '';
    }
  };

  const handleDeletePhoto = (index: number) => {
    setAttachedImages((prev) => prev.filter((_, i) => i !== index));
    triggerHaptic('selection');
  };

  const handleDocFilesChange = (e: ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (files && files.length > 0) {
      const fileList = Array.from(files);
      fileList.forEach((file: File) => {
        const reader = new FileReader();
        reader.onload = (event) => {
          if (event.target?.result) {
            let sizeStr = '';
            if (file.size < 1024) sizeStr = `${file.size} B`;
            else if (file.size < 1024 * 1024) sizeStr = `${(file.size / 1024).toFixed(1)} KB`;
            else sizeStr = `${(file.size / (1024 * 1024)).toFixed(1)} MB`;

            const newDoc: DocumentAttachment = {
              id: createUniqueId('doc'),
              name: file.name,
              size: sizeStr,
              type: file.type || 'application/octet-stream',
              dataUrl: event.target.result as string,
              uploadedAt: new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
            };
            setAttachedDocs((prev) => [...prev, newDoc]);
            triggerHaptic('success');
          }
        };
        reader.readAsDataURL(file);
      });
      e.target.value = '';
    }
  };

  const handleDeleteDoc = (id: string) => {
    triggerHaptic('selection');
    setAttachedDocs((prev) => prev.filter((d) => d.id !== id));
  };

  const handleAddPersonalInfoField = (label: string, defaultValue = '', isMasked = false) => {
    triggerHaptic('selection');
    const newField: PersonalInfoField = {
      id: createUniqueId('pi'),
      label,
      value: defaultValue,
      isMasked,
    };
    setPersonalInfoFields((prev) => [...prev, newField]);
  };

  const handleUpdatePersonalInfoField = (id: string, updates: Partial<PersonalInfoField>) => {
    setPersonalInfoFields((prev) =>
      prev.map((f) => (f.id === id ? { ...f, ...updates } : f))
    );
  };

  const handleRemovePersonalInfoField = (id: string) => {
    triggerHaptic('light');
    setPersonalInfoFields((prev) => prev.filter((f) => f.id !== id));
  };

  const handleInsertTimestamp = () => {
    const now = new Date();
    const timeStr = now.toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      hour: 'numeric',
      minute: '2-digit',
    });
    const stamp = `[${timeStr}]`;
    if (entryType === 'todo') {
      setTodoItems((prev) => [
        ...prev,
        { id: generateTodoId(), text: `Note created ${stamp}`, completed: false },
      ]);
    } else {
      const textarea = contentTextareaRef.current;
      if (textarea) {
        const start = textarea.selectionStart ?? content.length;
        const end = textarea.selectionEnd ?? content.length;
        const before = content.substring(0, start);
        const after = content.substring(end);
        const needsNewline = before.length > 0 && !before.endsWith('\n');
        const insertText = needsNewline ? `\n${stamp} ` : `${stamp} `;
        const newContent = before + insertText + after;
        setContent(newContent);
        setTimeout(() => {
          textarea.focus();
          const newPos = start + insertText.length;
          textarea.setSelectionRange(newPos, newPos);
        }, 15);
      } else {
        setContent((prev) => (prev ? `${prev}\n\n${stamp} ` : `${stamp} `));
      }
    }
    triggerHaptic('selection');
  };

  const handleInsertChecklist = () => {
    if (entryType === 'todo') {
      setTodoItems((prev) => [
        ...prev,
        { id: generateTodoId(), text: 'New task', completed: false },
      ]);
      triggerHaptic('selection');
      return;
    }

    const textarea = contentTextareaRef.current;
    if (textarea) {
      const start = textarea.selectionStart ?? content.length;
      const end = textarea.selectionEnd ?? content.length;
      const before = content.substring(0, start);
      const after = content.substring(end);
      const needsNewline = before.length > 0 && !before.endsWith('\n');
      const insertText = needsNewline ? '\n- [ ] ' : '- [ ] ';
      const newContent = before + insertText + after;
      setContent(newContent);
      triggerHaptic('selection');

      setTimeout(() => {
        textarea.focus();
        const newPos = start + insertText.length;
        textarea.setSelectionRange(newPos, newPos);
      }, 15);
    } else {
      setContent((prev) => (prev ? `${prev}\n- [ ] ` : '- [ ] '));
      triggerHaptic('selection');
    }
  };

  const handleContentKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter') {
      const textarea = e.currentTarget;
      const start = textarea.selectionStart;
      const before = textarea.value.substring(0, start);
      const lines = before.split('\n');
      const currentLine = lines[lines.length - 1];

      // Check if current line starts with "- [ ] " or "- [x] "
      const match = currentLine.match(/^(\s*-\s*\[(?: |x|X)\]\s*)(.*)$/);
      if (match) {
        e.preventDefault();
        const textAfterPrefix = match[2];

        if (textAfterPrefix.trim() === '') {
          // Empty checkbox line: pressing Enter clears the checkbox prefix on this line
          const lineStartIndex = start - currentLine.length;
          const after = textarea.value.substring(start);
          const newContent = textarea.value.substring(0, lineStartIndex) + after;
          setContent(newContent);
          setTimeout(() => {
            textarea.focus();
            textarea.setSelectionRange(lineStartIndex, lineStartIndex);
          }, 0);
        } else {
          // Non-empty checkbox line: pressing Enter continues a fresh checkbox on the next line
          const after = textarea.value.substring(start);
          const nextPrefix = '\n- [ ] ';
          const newContent = before + nextPrefix + after;
          setContent(newContent);
          setTimeout(() => {
            textarea.focus();
            const newPos = start + nextPrefix.length;
            textarea.setSelectionRange(newPos, newPos);
          }, 0);
        }
      }
    }
  };

  // Voice Note Recording (via '+' sub-menu)
  const [lightboxImg, setLightboxImg] = useState<string | null>(null);

  const startVoiceRecording = async () => {
    setIsPlusMenuOpen(false);
    triggerHaptic('medium');
    audioChunksRef.current = [];
    setRecordingDuration(0);
    recordingStartTimeRef.current = Date.now();

    // Stop any existing playback
    if (audioPlayerRef.current) {
      audioPlayerRef.current.pause();
      setActivePlayingId(null);
    }

    if (navigator.mediaDevices && navigator.mediaDevices.getUserMedia && typeof MediaRecorder !== 'undefined') {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        audioStreamRef.current = stream;
        const recorder = new MediaRecorder(stream);

        recorder.ondataavailable = (e) => {
          if (e.data && e.data.size > 0) {
            audioChunksRef.current.push(e.data);
          }
        };

        recorder.onstop = () => {
          if (audioStreamRef.current) {
            audioStreamRef.current.getTracks().forEach((track) => track.stop());
            audioStreamRef.current = null;
          }
          const blob = new Blob(audioChunksRef.current, {
            type: recorder.mimeType || 'audio/webm',
          });
          const url = URL.createObjectURL(blob);
          
          const elapsedSec = Math.max(1, Math.round((Date.now() - recordingStartTimeRef.current) / 1000));
          const mins = Math.floor(elapsedSec / 60);
          const secs = elapsedSec % 60;
          const durStr = `${mins}:${secs.toString().padStart(2, '0')}`;
          const finalDur = durStr === '0:00' ? '0:03' : durStr;

          setVoiceNotes((prev) => [
            ...prev,
            {
              id: createUniqueId('vn'),
              audioUrl: url,
              duration: finalDur,
              createdAt: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
              name: `Voice Note ${prev.length + 1}`,
            },
          ]);
          setHasVoiceNote(true);
          setIsRecordingAudio(false);
          setRecordingDuration(0);
          triggerHaptic('success');
        };

        recorder.start(250);
        mediaRecorderRef.current = recorder;
        setIsRecordingAudio(true);

        recordingIntervalRef.current = setInterval(() => {
          setRecordingDuration((prev) => prev + 1);
        }, 1000);
        return;
      } catch (err) {
        console.warn('Microphone access denied or unavailable, using simulated voice recording:', err);
      }
    }

    // Fallback if mic permission not granted in iframe
    setIsRecordingAudio(true);
    recordingIntervalRef.current = setInterval(() => {
      setRecordingDuration((prev) => prev + 1);
    }, 1000);
  };

  const stopVoiceRecording = () => {
    if (recordingIntervalRef.current) {
      clearInterval(recordingIntervalRef.current);
      recordingIntervalRef.current = null;
    }

    if (mediaRecorderRef.current) {
      if (mediaRecorderRef.current.state !== 'inactive') {
        mediaRecorderRef.current.stop();
      }
      mediaRecorderRef.current = null;
    } else {
      // Fallback: create sample audio WAV blob if microphone was simulated
      const sampleBlob = createSampleAudioBlob();
      const url = URL.createObjectURL(sampleBlob);
      const elapsedSec = Math.max(1, Math.round((Date.now() - recordingStartTimeRef.current) / 1000));
      const mins = Math.floor(elapsedSec / 60);
      const secs = elapsedSec % 60;
      const durStr = `${mins}:${secs.toString().padStart(2, '0')}`;
      const finalDur = durStr === '0:00' ? '0:03' : durStr;

      setVoiceNotes((prev) => [
        ...prev,
        {
          id: createUniqueId('vn'),
          audioUrl: url,
          duration: finalDur,
          createdAt: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
          name: `Voice Note ${prev.length + 1}`,
        },
      ]);
      setHasVoiceNote(true);
      setIsRecordingAudio(false);
      setRecordingDuration(0);
      triggerHaptic('success');
    }
  };

  const cancelVoiceRecording = () => {
    if (recordingIntervalRef.current) {
      clearInterval(recordingIntervalRef.current);
      recordingIntervalRef.current = null;
    }
    if (audioStreamRef.current) {
      audioStreamRef.current.getTracks().forEach((track) => track.stop());
      audioStreamRef.current = null;
    }
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
      try {
        mediaRecorderRef.current.stop();
      } catch (e) {}
    }
    setIsRecordingAudio(false);
    setRecordingDuration(0);
    triggerHaptic('light');
  };

  // Voice Note Playback and Deletion (in note editor)
  const togglePlayVoiceNote = (vn: VoiceNoteAttachment) => {
    if (activePlayingId === vn.id && audioPlayerRef.current) {
      if (audioPlayerRef.current.paused) {
        audioPlayerRef.current
          .play()
          .then(() => {
            setActivePlayingId(vn.id);
            triggerHaptic('selection');
          })
          .catch((e) => {
            console.warn('Audio resume error:', e);
          });
      } else {
        audioPlayerRef.current.pause();
        setActivePlayingId(null);
        triggerHaptic('selection');
      }
      return;
    }

    if (audioPlayerRef.current) {
      audioPlayerRef.current.pause();
      audioPlayerRef.current = null;
    }

    const audioUrl = vn.audioUrl || URL.createObjectURL(createSampleAudioBlob());
    const audio = new Audio(audioUrl);
    audioPlayerRef.current = audio;
    audio.currentTime = 0;
    setPlaybackTime(0);

    audio.ontimeupdate = () => {
      setPlaybackTime(Math.floor(audio.currentTime));
    };

    audio.onended = () => {
      setActivePlayingId(null);
      setPlaybackTime(0);
      triggerHaptic('light');
    };

    audio
      .play()
      .then(() => {
        setActivePlayingId(vn.id);
        triggerHaptic('selection');
      })
      .catch((e) => {
        console.warn('Audio playback error:', e);
        setActivePlayingId(null);
      });
  };

  const handleDeleteVoiceNote = (id: string) => {
    if (activePlayingId === id && audioPlayerRef.current) {
      audioPlayerRef.current.pause();
      audioPlayerRef.current = null;
      setActivePlayingId(null);
    }
    setVoiceNotes((prev) => {
      const filtered = prev.filter((item) => item.id !== id);
      if (filtered.length === 0) {
        setHasVoiceNote(false);
      }
      return filtered;
    });
    triggerHaptic('medium');
  };

  // Speech-to-Text Dictation (floating pill mic button)
  const handleToggleSpeechToText = () => {
    const SpeechRecognition =
      (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;

    if (isListeningSpeech) {
      if (recognitionRef.current) {
        try {
          recognitionRef.current.stop();
        } catch (e) {}
      }
      setIsListeningSpeech(false);
      setSpeechNotice(null);
      triggerHaptic('light');
      return;
    }

    if (!SpeechRecognition) {
      setSpeechNotice('Speech recognition is supported in Chrome, Safari & Edge. You can also record voice notes using +.');
      setTimeout(() => setSpeechNotice(null), 3500);
      return;
    }

    try {
      const recognition = new SpeechRecognition();
      recognition.continuous = true;
      recognition.interimResults = true;
      recognition.lang = navigator.language || 'en-US';

      recognition.onstart = () => {
        setIsListeningSpeech(true);
        setSpeechNotice('Listening... Speak to dictate');
        triggerHaptic('medium');
      };

      recognition.onresult = (event: any) => {
        let finalTranscript = '';
        for (let i = event.resultIndex; i < event.results.length; ++i) {
          if (event.results[i].isFinal) {
            finalTranscript += event.results[i][0].transcript;
          }
        }

        if (finalTranscript) {
          const text = finalTranscript.trim();
          if (entryType === 'todo') {
            setTodoItems((prev) => [
              ...prev,
              { id: generateTodoId(), text, completed: false },
            ]);
          } else if (entryType === 'passwords') {
            setSecretNotes((prev) => (prev ? `${prev}\n• ${text}` : `• ${text}`));
            setShowSecretNotes(true);
          } else {
            setContent((prev) => (prev ? `${prev} ${text}` : text));
          }
          triggerHaptic('selection');
        }
      };

      recognition.onerror = (event: any) => {
        console.warn('Speech recognition notice:', event.error);
        if (event.error === 'not-allowed') {
          setSpeechNotice('Microphone permission blocked in browser.');
        } else if (event.error === 'no-speech') {
          // silent
        } else {
          setSpeechNotice(`Speech dictation: ${event.error}`);
        }
        setIsListeningSpeech(false);
        setTimeout(() => setSpeechNotice(null), 3500);
      };

      recognition.onend = () => {
        setIsListeningSpeech(false);
        setSpeechNotice(null);
      };

      recognitionRef.current = recognition;
      recognition.start();
    } catch (err: any) {
      console.warn('Failed to start speech recognition:', err);
      setSpeechNotice('Speech dictation is unavailable.');
      setTimeout(() => setSpeechNotice(null), 3000);
    }
  };

  const handleSave = () => {
    if (audioPlayerRef.current) {
      audioPlayerRef.current.pause();
    }

    let finalTitle = title.trim();
    let finalContent = content.trim();

    const hasAnyVoice = voiceNotes.length > 0;
    const primaryVoiceUrl = voiceNotes[0]?.audioUrl || undefined;
    const primaryVoiceDur = voiceNotes[0]?.duration || undefined;
    const primaryImageUrl = attachedImages[0] || undefined;

    const targetNote = linkedExistingNote || editingNote;

    if (targetNote && onUpdateNote) {
      if (entryType === 'passwords') {
        finalTitle = capitalizeFirstChar(
          serviceName.trim() ||
            title.trim() ||
            emailUsername.trim() ||
            (personalInfoFields[0]?.label ? `${personalInfoFields[0].label} Record` : 'Safe Item')
        );
        const lines = [];
        if (emailUsername) lines.push(`Email/Username: ${emailUsername}`);
        if (passwordValue) lines.push(`Password: ${passwordValue}`);
        personalInfoFields.forEach((field) => {
          if (field.value) lines.push(`${field.label}: ${field.value}`);
        });
        if (secretNotes) lines.push(`Notes: ${secretNotes}`);
        finalContent = lines.join('\n');

        onUpdateNote({
          ...targetNote,
          title: finalTitle,
          content: finalContent,
          entryType: 'passwords',
          isSafe: true,
          isVault: true,
          service: serviceName,
          email: emailUsername,
          password: passwordValue,
          tags: safeTags.length > 0 ? safeTags : undefined,
          personalInfo: personalInfoFields.length > 0 ? personalInfoFields : undefined,
          documents: attachedDocs.length > 0 ? attachedDocs : undefined,
          hasVoiceNote: hasAnyVoice,
          voiceDuration: primaryVoiceDur,
          voiceAudioUrl: primaryVoiceUrl,
          voiceNotes: voiceNotes.length > 0 ? voiceNotes : undefined,
          imageUrl: primaryImageUrl,
          images: attachedImages.length > 0 ? attachedImages : undefined,
        });
      } else if (entryType === 'todo') {
        finalTitle = capitalizeFirstChar(title.trim() || 'Todo Checklist');
        const finalTodoItems = [...todoItems];
        if (newTodoInput.trim()) {
          finalTodoItems.push({
            id: generateTodoId(),
            text: newTodoInput.trim(),
            completed: false,
          });
        }
        const itemsList = finalTodoItems
          .map((t) => `${t.completed ? '[x]' : '[ ]'} ${t.text}`)
          .join('\n');
        finalContent = itemsList;

        onUpdateNote({
          ...targetNote,
          title: finalTitle,
          content: finalContent,
          entryType: 'todo',
          isTodo: true,
          todoItems: finalTodoItems,
          todoIcon: todoIcon || targetNote.todoIcon || detectTodoIcon(finalTitle),
          documents: attachedDocs.length > 0 ? attachedDocs : undefined,
          hasVoiceNote: hasAnyVoice,
          voiceDuration: primaryVoiceDur,
          voiceAudioUrl: primaryVoiceUrl,
          voiceNotes: voiceNotes.length > 0 ? voiceNotes : undefined,
          imageUrl: primaryImageUrl,
          images: attachedImages.length > 0 ? attachedImages : undefined,
        });
      } else {
        finalTitle = capitalizeFirstChar(title.trim() || (entryType === 'diary' ? 'Diary Entry' : 'Untitled Note'));
        onUpdateNote({
          ...targetNote,
          title: finalTitle,
          content: finalContent,
          entryType,
          documents: attachedDocs.length > 0 ? attachedDocs : undefined,
          hasVoiceNote: hasAnyVoice,
          voiceDuration: primaryVoiceDur,
          voiceAudioUrl: primaryVoiceUrl,
          voiceNotes: voiceNotes.length > 0 ? voiceNotes : undefined,
          imageUrl: primaryImageUrl,
          images: attachedImages.length > 0 ? attachedImages : undefined,
        });
      }
    } else if (entryType === 'passwords') {
      finalTitle = capitalizeFirstChar(
        serviceName.trim() ||
          title.trim() ||
          emailUsername.trim() ||
          (personalInfoFields[0]?.label ? `${personalInfoFields[0].label} Record` : 'Safe Item')
      );
      const lines = [];
      if (emailUsername) lines.push(`Email/Username: ${emailUsername}`);
      if (passwordValue) lines.push(`Password: ${passwordValue}`);
      personalInfoFields.forEach((field) => {
        if (field.value) lines.push(`${field.label}: ${field.value}`);
      });
      if (secretNotes) lines.push(`Notes: ${secretNotes}`);
      finalContent = lines.join('\n');

      onSaveNote(finalTitle, finalContent, {
        entryType: 'passwords',
        isSafe: true,
        service: serviceName,
        email: emailUsername,
        password: passwordValue,
        tags: safeTags.length > 0 ? safeTags : undefined,
        personalInfo: personalInfoFields.length > 0 ? personalInfoFields : undefined,
        documents: attachedDocs.length > 0 ? attachedDocs : undefined,
        hasVoiceNote: hasAnyVoice,
        voiceDuration: primaryVoiceDur,
        voiceAudioUrl: primaryVoiceUrl,
        voiceNotes: voiceNotes.length > 0 ? voiceNotes : undefined,
        imageUrl: primaryImageUrl,
        images: attachedImages.length > 0 ? attachedImages : undefined,
      });
    } else if (entryType === 'todo') {
      finalTitle = capitalizeFirstChar(title.trim() || 'Todo Checklist');
      const finalTodoItems = [...todoItems];
      if (newTodoInput.trim()) {
        finalTodoItems.push({
          id: generateTodoId(),
          text: newTodoInput.trim(),
          completed: false,
        });
      }
      const itemsList = finalTodoItems
        .map((t) => `${t.completed ? '[x]' : '[ ]'} ${t.text}`)
        .join('\n');
      finalContent = itemsList;

      onSaveNote(finalTitle, finalContent, {
        entryType: 'todo',
        isTodo: true,
        todoItems: finalTodoItems,
        todoIcon: todoIcon || detectTodoIcon(finalTitle),
        documents: attachedDocs.length > 0 ? attachedDocs : undefined,
        hasVoiceNote: hasAnyVoice,
        voiceDuration: primaryVoiceDur,
        voiceAudioUrl: primaryVoiceUrl,
        voiceNotes: voiceNotes.length > 0 ? voiceNotes : undefined,
        imageUrl: primaryImageUrl,
        images: attachedImages.length > 0 ? attachedImages : undefined,
      });
    } else {
      finalTitle = capitalizeFirstChar(title.trim() || (entryType === 'diary' ? 'Diary Entry' : 'Untitled Note'));
      onSaveNote(finalTitle, finalContent, {
        entryType,
        documents: attachedDocs.length > 0 ? attachedDocs : undefined,
        hasVoiceNote: hasAnyVoice,
        voiceDuration: primaryVoiceDur,
        voiceAudioUrl: primaryVoiceUrl,
        voiceNotes: voiceNotes.length > 0 ? voiceNotes : undefined,
        imageUrl: primaryImageUrl,
        images: attachedImages.length > 0 ? attachedImages : undefined,
      });
    }

    onClose();
  };

  const isDesktop = useIsDesktop();
  const keyboardOffset = useKeyboardOffset();
  const safeEntryType: EntryType = typeConfig[entryType] ? entryType : 'notes';

  return (
    <AnimatePresence>
      {isOpen && (
        <div
          style={{
            paddingBottom: !isDesktop && keyboardOffset > 0 ? `${keyboardOffset}px` : undefined,
            transition: 'padding-bottom 0.28s cubic-bezier(0.22, 1, 0.36, 1)',
          }}
          className="fixed inset-0 z-50 flex flex-col justify-end md:justify-center md:items-center p-0 md:p-6 pointer-events-auto"
        >
          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="absolute inset-0 bg-black/75 backdrop-blur-md"
          />

          {/* Dialog/Drawer Sheet */}
          <motion.div
            initial={isDesktop ? { opacity: 0, scale: 0.94 } : { y: '100%' }}
            animate={isDesktop ? { opacity: 1, scale: 1 } : { y: 0 }}
            exit={isDesktop ? { opacity: 0, scale: 0.94 } : { y: '100%' }}
            transition={
              isDesktop
                ? { duration: 0.18, ease: [0.16, 1, 0.3, 1] }
                : { duration: 0.32, ease: [0.22, 1, 0.36, 1] }
            }
            className={`relative w-full mx-auto rounded-t-[28px] md:rounded-[28px] pt-2 md:pt-5 pb-5 px-5 md:px-7 shadow-2xl flex flex-col ${
              isExpanded
                ? 'max-w-md md:max-w-3xl h-[86vh] md:h-[82vh]'
                : 'max-w-md md:max-w-xl h-auto max-h-[88vh] md:max-h-[85vh]'
            } ${
              isSuggestionsActive ? 'overflow-visible' : 'overflow-hidden'
            } transition-[height,max-height,max-width] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${
              isDark ? 'bg-[#0a0a0a] text-[#fbfaf7]' : 'bg-[#ffffff] text-neutral-900 border border-[#ede4d8]'
            }`}
          >
            {/* Top subtle drag pill (mobile only) - tap or drag up to expand length, drag down to collapse */}
            <div
              className="flex justify-center pb-2 pt-1 md:hidden cursor-pointer touch-none select-none group -mt-1"
              onClick={() => {
                triggerHaptic('light');
                setIsExpanded((prev) => !prev);
              }}
              onTouchStart={(e) => {
                dragStartYRef.current = e.touches[0].clientY;
              }}
              onTouchEnd={(e) => {
                if (dragStartYRef.current === null) return;
                const deltaY = e.changedTouches[0].clientY - dragStartYRef.current;
                dragStartYRef.current = null;
                if (deltaY < -30) {
                  // Dragged upwards -> increase length
                  triggerHaptic('light');
                  setIsExpanded(true);
                } else if (deltaY > 40) {
                  // Dragged downwards -> collapse if expanded, or close if already low
                  triggerHaptic('light');
                  if (isExpanded) {
                    setIsExpanded(false);
                  } else {
                    onClose();
                  }
                }
              }}
              aria-label={isExpanded ? 'Collapse sheet' : 'Expand sheet'}
              title={isExpanded ? 'Collapse sheet' : 'Drag or tap to expand'}
            >
              <div
                className={`w-10 h-1.5 rounded-full transition-all duration-200 group-hover:scale-x-110 ${
                  isDark
                    ? isExpanded
                      ? 'bg-[#38a3c2]/50'
                      : 'bg-white/15'
                    : isExpanded
                    ? 'bg-[#1a5d74]/50'
                    : 'bg-[#ede4d8]'
                }`}
              />
            </div>

            {/* Header: Left segmented icon tabs (Note, Todo, Safe, Diary) and Right Save button */}
            <div className="flex items-center justify-between gap-2 py-1.5 relative z-30">
              {/* Left: Icon Tabs (replaces dropdown) */}
              <div
                role="tablist"
                aria-label="Entry format"
                className={`inline-flex items-center p-1 rounded-full border transition-colors ${
                  isDark
                    ? 'bg-[#111111] border-white/10'
                    : 'bg-[#faf6f0] border-[#ede4d8]'
                }`}
              >
                {(['notes', 'todo', 'passwords', 'diary'] as EntryType[]).map((typeKey) => {
                  const item = typeConfig[typeKey];
                  const ItemIcon = item.icon;
                  const isSelected = safeEntryType === typeKey;
                  const activeIconColor =
                    typeKey === 'notes'
                      ? isDark
                        ? 'text-sky-400'
                        : 'text-sky-600'
                      : typeKey === 'todo'
                      ? isDark
                        ? 'text-emerald-400'
                        : 'text-emerald-600'
                      : typeKey === 'passwords'
                      ? isDark
                        ? 'text-amber-400'
                        : 'text-amber-600'
                      : isDark
                      ? 'text-purple-400'
                      : 'text-purple-600';

                  return (
                    <button
                      key={typeKey}
                      id={`select-type-${typeKey}`}
                      role="tab"
                      aria-selected={isSelected}
                      aria-label={item.label}
                      title={item.label}
                      type="button"
                      onClick={() => {
                        if (typeKey === 'diary' && onOpenDiaryDraft) {
                          triggerHaptic('selection');
                          onOpenDiaryDraft({
                            title,
                            content,
                            images: attachedImages,
                          });
                          onClose();
                          return;
                        }
                        setEntryType(typeKey);
                        triggerHaptic('selection');
                      }}
                      className={`relative w-8.5 h-8.5 rounded-full flex items-center justify-center transition-colors cursor-pointer select-none active:scale-95 ${
                        isSelected
                          ? activeIconColor
                          : isDark
                          ? 'text-neutral-500 hover:text-neutral-200'
                          : 'text-neutral-500 hover:text-neutral-900'
                      }`}
                    >
                      {isSelected && (
                        <motion.span
                          layoutId="composer-format-pill"
                          transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                          className={`absolute inset-0 rounded-full ${
                            isDark
                              ? 'bg-[#1f1f1f] border border-white/12 shadow-xs'
                              : 'bg-white border border-[#ede4d8] shadow-xs'
                          }`}
                        />
                      )}
                      <ItemIcon className="w-4 h-4 relative z-10 stroke-[2]" />
                    </button>
                  );
                })}
              </div>

              {/* Right controls: Save button & Close button */}
              <div className="flex items-center gap-1.5 sm:gap-2 relative">
                {/* Save Button: High-contrast modern pill */}
                <button
                  id="drawer-save-btn"
                  type="button"
                  onClick={handleSave}
                  className={`h-8 px-4 rounded-full flex items-center gap-1.5 font-medium text-xs active:scale-95 transition-all shadow-sm ${
                    isDark
                      ? 'bg-[#38a3c2] text-black font-semibold hover:bg-[#38a3c2]/90 shadow-cyan-950/30'
                      : 'bg-[#1a5d74] text-white hover:bg-[#154a5c] shadow-teal-900/20'
                  }`}
                >
                  <Check className="w-3.5 h-3.5 stroke-[2.4]" />
                  <span>{editingNote ? 'Update' : 'Save'}</span>
                </button>

                {/* Close Button: Explicit X button for desktop only */}
                <button
                  id="drawer-close-btn"
                  type="button"
                  onClick={onClose}
                  aria-label="Close modal"
                  title="Close (Esc)"
                  className={`w-8 h-8 rounded-full hidden sm:flex items-center justify-center active:scale-95 transition-all ${
                    isDark
                      ? 'text-neutral-400 hover:text-white hover:bg-white/10'
                      : 'text-neutral-500 hover:text-neutral-900 hover:bg-black/5'
                  }`}
                >
                  <X className="w-4 h-4 stroke-[2]" />
                </button>
              </div>
            </div>

            {/* DYNAMIC BODY: Fluid and borderless (NO split lines anywhere) */}
            <div
              className={`${
                isExpanded ? 'flex-1 min-h-0' : 'max-h-[60vh] md:max-h-[64vh]'
              } ${
                isSuggestionsActive
                  ? 'overflow-visible relative z-50'
                  : 'overflow-y-auto'
              } no-scrollbar pt-1.5 ${
                entryType === 'todo' ? 'pb-4' : 'pb-2'
              } transition-all`}
            >
              <AnimatePresence mode="wait">
                {/* 1. DIARY FORMAT (Clean, elegant notepad) */}
                {entryType === 'diary' && (
                  <motion.div
                    key="body-diary"
                    initial={{ opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -6 }}
                    transition={{ duration: 0.15 }}
                    className="space-y-2.5"
                  >
                    <div className="text-xs font-medium text-neutral-500">
                      {new Date().toLocaleDateString('en-US', {
                        weekday: 'long',
                        month: 'short',
                        day: 'numeric',
                      })}
                    </div>

                    <input
                      ref={titleInputRef}
                      type="text"
                      value={title}
                      onChange={(e) => setTitle(e.target.value)}
                      onClick={handleTitleBarClick}
                      onDoubleClick={handleTitleBarDoubleClick}
                      onTouchEnd={handleTitleBarTouchEnd}
                      placeholder="Title..."
                      className={`w-full bg-transparent text-xl font-bold tracking-tight placeholder:text-neutral-600 focus:outline-none ${
                        isDark ? 'text-white' : 'text-neutral-900'
                      }`}
                    />

                    <textarea
                      ref={contentTextareaRef}
                      value={content}
                      onChange={(e) => {
                        setContent(e.target.value);
                        e.target.style.height = 'auto';
                        e.target.style.height = `${Math.min(
                          Math.max(e.target.scrollHeight, 68),
                          isExpanded ? 360 : 180
                        )}px`;
                      }}
                      onKeyDown={handleContentKeyDown}
                      placeholder="Write your thoughts..."
                      rows={attachedImages.length > 0 ? 2 : 3}
                      className={`w-full bg-transparent text-sm placeholder:text-neutral-600 focus:outline-none resize-none leading-relaxed transition-[height] ${
                        isDark ? 'text-neutral-200' : 'text-neutral-700'
                      }`}
                    />
                  </motion.div>
                )}

                {/* 2. PASSWORDS / KEYS FORMAT (Asks for title, email, password) */}
                {entryType === 'passwords' && (
                  <motion.div
                    key="body-passwords"
                    initial={{ opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -6 }}
                    transition={{ duration: 0.15 }}
                    className="space-y-3"
                  >
                    {/* Card 1: TITLE */}
                    <div
                      className={`p-3.5 rounded-2xl transition-colors ${
                        isDark ? 'bg-[#18181a]' : 'bg-neutral-100/80'
                      }`}
                    >
                      <div className="flex items-center justify-between mb-1.5">
                        {/* Left: Title Label / Choose type toggle */}
                        <div className="flex items-center gap-2">
                          <label
                            onClick={() => {
                              triggerHaptic('light');
                              setShowSafeTypeMenu((prev) => !prev);
                            }}
                            className={`text-[10px] font-semibold uppercase tracking-wider cursor-pointer select-none transition-colors ${
                              showSafeTypeMenu
                                ? isDark
                                  ? 'text-white'
                                  : 'text-neutral-900'
                                : isDark
                                ? 'text-neutral-400 hover:text-neutral-300'
                                : 'text-neutral-500 hover:text-neutral-700'
                            }`}
                          >
                            TITLE
                          </label>
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              triggerHaptic('light');
                              setShowSafeTypeMenu((prev) => !prev);
                            }}
                            className={`text-[10px] flex items-center gap-1 font-medium transition-colors ${
                              showSafeTypeMenu
                                ? isDark
                                  ? 'text-white'
                                  : 'text-neutral-900'
                                : isDark
                                ? 'text-neutral-400 hover:text-white'
                                : 'text-neutral-500 hover:text-neutral-900'
                            }`}
                          >
                            <span>Choose type</span>
                            <ChevronDown
                              className={`w-3 h-3 transition-transform duration-200 ${
                                showSafeTypeMenu ? 'rotate-180' : ''
                              }`}
                            />
                          </button>
                        </div>

                        {/* Right: # (Tag) button directly next to PenLine (Pencil) */}
                        <div className="flex items-center gap-1.5">
                          <button
                            id="safe-tag-btn"
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              triggerHaptic('light');
                              setShowTagPicker((prev) => !prev);
                            }}
                            className={`px-1.5 py-0.5 rounded-lg text-xs font-semibold flex items-center gap-0.5 active:scale-95 transition-all ${
                              showTagPicker || safeTags.length > 0
                                ? isDark
                                  ? 'bg-amber-500/20 text-amber-300 font-bold'
                                  : 'bg-amber-100 text-amber-800 font-bold'
                                : isDark
                                ? 'text-neutral-400 hover:text-white hover:bg-neutral-800/80'
                                : 'text-neutral-500 hover:text-neutral-900 hover:bg-neutral-200/70'
                            }`}
                            title="Tag this safe item (#social, #ott, #api...)"
                          >
                            <Hash className="w-3.5 h-3.5 stroke-[2.2]" />
                            {safeTags.length > 0 && (
                              <span className="text-[10px] font-bold leading-none">{safeTags.length}</span>
                            )}
                          </button>
                          <PenLine
                            className={`w-3.5 h-3.5 ${
                              isDark ? 'text-neutral-500' : 'text-neutral-400'
                            }`}
                          />
                        </div>
                      </div>

                      <input
                        ref={titleInputRef}
                        type="text"
                        name="memento_vault_title"
                        autoComplete="off"
                        autoCorrect="off"
                        spellCheck={false}
                        value={serviceName}
                        onChange={(e) => handleSafeTitleChange(e.target.value)}
                        placeholder={safePlaceholder}
                        className={`w-full bg-transparent text-sm focus:outline-none placeholder:text-neutral-500 ${
                          isDark ? 'text-white' : 'text-neutral-900'
                        }`}
                      />

                      {/* Active tags pills (shown if any tags exist) */}
                      {safeTags.length > 0 && (
                        <div className="flex flex-wrap items-center gap-1.5 mt-2.5 pt-2 border-t border-dashed border-neutral-700/25 dark:border-neutral-700/30">
                          {safeTags.map((tag, sIdx) => (
                            <span
                              key={`safe-tag-${tag}-${sIdx}`}
                              className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-medium transition-all ${
                                isDark
                                  ? 'bg-amber-500/15 text-amber-300 hover:bg-amber-500/25'
                                  : 'bg-amber-50 text-amber-800 border border-amber-200/60'
                              }`}
                            >
                              <span>#{tag}</span>
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  triggerHaptic('light');
                                  setSafeTags((prev) => prev.filter((t) => t !== tag));
                                }}
                                className="hover:opacity-80 p-0.5 -mr-0.5 rounded-full"
                                title={`Remove #${tag}`}
                              >
                                <X className="w-2.5 h-2.5" />
                              </button>
                            </span>
                          ))}
                        </div>
                      )}

                      {/* Tag Picker Bar (when showTagPicker is active) */}
                      <AnimatePresence>
                        {showTagPicker && (
                          <motion.div
                            initial={{ opacity: 0, height: 0 }}
                            animate={{ opacity: 1, height: 'auto' }}
                            exit={{ opacity: 0, height: 0 }}
                            transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
                            className="overflow-hidden"
                          >
                            <div className="mt-2.5 pt-2.5 border-t border-neutral-700/20 dark:border-neutral-800/60">
                              <div className="flex items-center justify-between text-[10px] uppercase font-semibold tracking-wider text-neutral-400 mb-2">
                                <span>Tags</span>
                                <span className="text-[9px] text-neutral-500 lowercase">tap to toggle</span>
                              </div>

                              {/* Quick suggestions pills */}
                              <div className="flex flex-wrap items-center gap-1.5 mb-2">
                                {QUICK_SAFE_TAGS.map((tag, qIdx) => {
                                  const isSelected = safeTags.includes(tag);
                                  return (
                                    <button
                                      key={`quick-safe-tag-${tag}-${qIdx}`}
                                      type="button"
                                      onClick={(e) => {
                                        e.stopPropagation();
                                        toggleSafeTag(tag);
                                      }}
                                      className={`text-xs px-2.5 py-1 rounded-lg font-medium transition-all active:scale-95 ${
                                        isSelected
                                          ? isDark
                                            ? 'bg-amber-500/25 text-amber-300 font-semibold'
                                            : 'bg-amber-100 text-amber-800 font-semibold'
                                          : isDark
                                          ? 'bg-neutral-800/70 hover:bg-neutral-800 text-neutral-300'
                                          : 'bg-neutral-200/70 hover:bg-neutral-200 text-neutral-700'
                                      }`}
                                    >
                                      #{tag}
                                    </button>
                                  );
                                })}
                              </div>

                              {/* Custom tag input */}
                              <div
                                className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl ${
                                  isDark ? 'bg-[#121214]' : 'bg-white border border-neutral-200/80'
                                }`}
                              >
                                <span className="text-xs font-semibold text-neutral-500">#</span>
                                <input
                                  type="text"
                                  value={customTagInput}
                                  onChange={(e) => setCustomTagInput(e.target.value)}
                                  onKeyDown={(e) => {
                                    if (e.key === 'Enter') {
                                      e.preventDefault();
                                      handleAddCustomTag();
                                    }
                                  }}
                                  placeholder="Add custom tag (e.g. streaming, gaming)..."
                                  className={`flex-1 bg-transparent text-xs focus:outline-none placeholder:text-neutral-500 ${
                                    isDark ? 'text-white' : 'text-neutral-900'
                                  }`}
                                />
                                {customTagInput.trim() && (
                                  <button
                                    type="button"
                                    onClick={handleAddCustomTag}
                                    className={`text-[11px] px-2 py-0.5 rounded-md font-medium ${
                                      isDark
                                        ? 'bg-neutral-800 text-white hover:bg-neutral-700'
                                        : 'bg-neutral-200 text-neutral-800 hover:bg-neutral-300'
                                    }`}
                                  >
                                    Add
                                  </button>
                                )}
                              </div>
                            </div>
                          </motion.div>
                        )}
                      </AnimatePresence>

                      {/* In-Flow Card for Suggested Types - matching Screenshot 2 */}
                      <AnimatePresence>
                        {showSafeTypeMenu && (
                          <motion.div
                            initial={{ opacity: 0, height: 0 }}
                            animate={{ opacity: 1, height: 'auto' }}
                            exit={{ opacity: 0, height: 0 }}
                            transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
                            className="overflow-hidden"
                          >
                            <div
                              className={`mt-2.5 p-1.5 rounded-2xl transition-colors ${
                                isDark
                                  ? 'bg-[#121212] text-white border border-neutral-800'
                                  : 'bg-white text-neutral-900 shadow-sm border border-[#ede4d8]'
                              }`}
                            >
                              <div className="px-2.5 pt-1.5 pb-2 flex items-center justify-between text-[10px] uppercase font-semibold tracking-wider text-neutral-400">
                                <span>Suggested Types</span>
                                <span className="text-[9px] text-neutral-500 lowercase">tap to select</span>
                              </div>

                              <div className="max-h-56 overflow-y-auto space-y-0.5 py-0.5 no-scrollbar">
                                {SAFE_SUGGESTED_TYPES.map((preset) => {
                                  const IconComp = preset.icon;
                                  const hasTag = safeTags.includes(preset.defaultTag);
                                  const isSelected = field1Label === preset.field1Label || hasTag;
                                  return (
                                    <button
                                      key={preset.label}
                                      type="button"
                                      onClick={(e) => {
                                        e.stopPropagation();
                                        triggerHaptic('light');
                                        lastAutoPredictedTag.current = null;
                                        // Do NOT fill title text box - keep user's input intact
                                        if (!safeTags.includes(preset.defaultTag)) {
                                          setSafeTags((prev) => [...prev, preset.defaultTag]);
                                        }
                                        setField1Label(preset.field1Label);
                                        setField1Placeholder(preset.field1Placeholder);
                                        setField2Label(preset.field2Label);
                                        setField2Placeholder(preset.field2Placeholder);
                                        if (preset.placeholder) {
                                          setSafePlaceholder(preset.placeholder);
                                        }
                                        setShowSafeTypeMenu(false);
                                        setTimeout(() => {
                                          titleInputRef.current?.focus();
                                        }, 60);
                                      }}
                                      className={`w-full px-2.5 py-2 rounded-xl flex items-center justify-between text-left transition-all ${
                                        isSelected
                                          ? isDark
                                            ? 'bg-white/10 text-white font-medium'
                                            : 'bg-neutral-100 text-neutral-900 font-semibold'
                                          : isDark
                                          ? 'hover:bg-white/5 text-neutral-200'
                                          : 'hover:bg-neutral-50 text-neutral-800'
                                      }`}
                                    >
                                      <div className="flex items-center gap-2.5 min-w-0">
                                        <div
                                          className={`w-6 h-6 rounded-lg flex items-center justify-center shrink-0 ${
                                            isDark ? preset.iconDark : preset.iconLight
                                          }`}
                                        >
                                          <IconComp className="w-3.5 h-3.5 stroke-[2]" />
                                        </div>
                                        <span className="text-xs font-medium truncate">
                                          {preset.label}
                                        </span>
                                      </div>

                                      <div className="flex items-center gap-1.5 shrink-0 ml-2">
                                        <span
                                          className={`text-[10px] px-1.5 py-0.5 rounded-md font-medium ${
                                            isDark ? preset.badgeDark : preset.badgeLight
                                          }`}
                                        >
                                          {preset.badge}
                                        </span>
                                        {hasTag && (
                                          <Check className="w-3.5 h-3.5 text-emerald-500 stroke-[2.5]" />
                                        )}
                                      </div>
                                    </button>
                                  );
                                })}
                              </div>
                            </div>
                          </motion.div>
                        )}
                      </AnimatePresence>
                    </div>

                    {/* Card 2: EMAIL OR USERNAME */}
                    <div
                      className={`p-3.5 rounded-2xl transition-colors ${
                        isDark ? 'bg-[#18181a]' : 'bg-neutral-100/80'
                      }`}
                    >
                      <label
                        className={`block text-[10px] font-semibold uppercase tracking-wider mb-1.5 ${
                          isDark ? 'text-neutral-400' : 'text-neutral-500'
                        }`}
                      >
                        {field1Label}
                      </label>
                      <input
                        type="text"
                        name="memento_vault_username"
                        autoComplete="off"
                        autoCapitalize="none"
                        autoCorrect="off"
                        spellCheck={false}
                        value={emailUsername}
                        onChange={(e) => setEmailUsername(e.target.value)}
                        placeholder={field1Placeholder}
                        className={`w-full bg-transparent text-sm focus:outline-none placeholder:text-neutral-500 ${
                          isDark ? 'text-white' : 'text-neutral-900'
                        }`}
                      />
                    </div>

                    {/* Card 3: PASSWORD / KEY */}
                    <div
                      className={`p-3.5 rounded-2xl transition-colors ${
                        isDark ? 'bg-[#18181a]' : 'bg-neutral-100/80'
                      }`}
                    >
                      <div className="flex items-center justify-between mb-1.5">
                        <label
                          className={`text-[10px] font-semibold uppercase tracking-wider ${
                            isDark ? 'text-neutral-400' : 'text-neutral-500'
                          }`}
                        >
                          {field2Label}
                        </label>
                        <button
                          type="button"
                          onClick={() => {
                            const chars =
                              'abcdefghjkmnpqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789!@#$%^&*';
                            let pass = '';
                            for (let i = 0; i < 14; i++) {
                              pass += chars.charAt(Math.floor(Math.random() * chars.length));
                            }
                            setPasswordValue(pass);
                            setShowPassword(true);
                            triggerHaptic('light');
                          }}
                          className={`text-[11px] font-medium flex items-center gap-1.5 transition-colors ${
                            isDark
                              ? 'text-neutral-300 hover:text-white'
                              : 'text-neutral-700 hover:text-neutral-900'
                          }`}
                        >
                          <Sparkles className="w-3.5 h-3.5" />
                          <span>Generate</span>
                        </button>
                      </div>

                      <div className="relative flex items-center">
                        <input
                          type={showPassword ? 'text' : 'password'}
                          name="memento_vault_password"
                          autoComplete="new-password"
                          autoCorrect="off"
                          spellCheck={false}
                          value={passwordValue}
                          onChange={(e) => setPasswordValue(e.target.value)}
                          placeholder={field2Placeholder}
                          className={`w-full pr-8 bg-transparent text-sm font-mono focus:outline-none placeholder:text-neutral-500 ${
                            isDark ? 'text-white' : 'text-neutral-900'
                          }`}
                        />
                        <button
                          type="button"
                          onClick={() => {
                            setShowPassword((prev) => !prev);
                            triggerHaptic('light');
                          }}
                          className={`p-1 rounded-md transition-colors ${
                            isDark
                              ? 'text-neutral-400 hover:text-white'
                              : 'text-neutral-500 hover:text-neutral-900'
                          }`}
                          aria-label={showPassword ? 'Hide password' : 'Show password'}
                        >
                          {showPassword ? (
                            <EyeOff className="w-4 h-4" />
                          ) : (
                            <Eye className="w-4 h-4" />
                          )}
                        </button>
                      </div>

                      {/* Real-time Password Strength Meter */}
                      {passwordValue.trim() && (
                        <div className="mt-2.5 pt-2 border-t border-neutral-700/20 dark:border-neutral-800/60 select-none">
                          <div className="flex items-center justify-between text-[10px] mb-1">
                            <span className="text-neutral-400 font-medium">
                              Strength: <strong className={passwordStrength.color}>{passwordStrength.label}</strong>
                            </span>
                            <span className="text-[10px] text-neutral-500">{passwordValue.length} characters</span>
                          </div>
                          <div className="w-full h-1 rounded-full bg-neutral-200 dark:bg-neutral-800 overflow-hidden">
                            <div
                              className={`h-full rounded-full transition-all duration-300 ${passwordStrength.barColor}`}
                              style={{ width: `${passwordStrength.score}%` }}
                            />
                          </div>
                        </div>
                      )}
                    </div>

                      {/* Custom Personal Identifier Fields if any */}
                      {personalInfoFields.length > 0 && (
                        <div className="space-y-2 pt-1">
                          {personalInfoFields.map((field) => (
                            <div
                              key={field.id}
                              className={`p-2.5 sm:p-3 rounded-2xl border transition-colors ${
                                isDark
                                  ? 'bg-[#121212] border-neutral-800'
                                  : 'bg-white border-[#ede4d8] shadow-xs'
                              }`}
                            >
                              <div className="flex items-center justify-between mb-1.5">
                                <input
                                  type="text"
                                  value={field.label}
                                  onChange={(e) =>
                                    handleUpdatePersonalInfoField(field.id, {
                                      label: e.target.value,
                                    })
                                  }
                                  placeholder="Field Name"
                                  className={`text-[10.5px] font-semibold uppercase tracking-wider bg-transparent focus:outline-none ${
                                    isDark ? 'text-neutral-400' : 'text-neutral-500'
                                  }`}
                                />
                                <div className="flex items-center gap-1">
                                  <button
                                    type="button"
                                    onClick={() => {
                                      triggerHaptic('light');
                                      handleUpdatePersonalInfoField(field.id, {
                                        isMasked: !field.isMasked,
                                      });
                                    }}
                                    className={`w-6 h-6 rounded-md flex items-center justify-center transition-colors ${
                                      field.isMasked
                                        ? isDark
                                          ? 'bg-neutral-800 text-emerald-400'
                                          : 'bg-neutral-100 text-emerald-600'
                                        : isDark
                                        ? 'text-neutral-400 hover:text-white'
                                        : 'text-neutral-500 hover:text-neutral-900'
                                    }`}
                                    title={field.isMasked ? 'Masked' : 'Visible'}
                                  >
                                    {field.isMasked ? (
                                      <EyeOff className="w-3.5 h-3.5" />
                                    ) : (
                                      <Eye className="w-3.5 h-3.5" />
                                    )}
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => handleRemovePersonalInfoField(field.id)}
                                    className="w-6 h-6 rounded-md flex items-center justify-center text-neutral-400 hover:text-red-400 transition-colors"
                                    title="Delete field"
                                  >
                                    <Trash2 className="w-3.5 h-3.5" />
                                  </button>
                                </div>
                              </div>

                              <input
                                type={field.isMasked ? 'password' : 'text'}
                                value={field.value}
                                onChange={(e) =>
                                  handleUpdatePersonalInfoField(field.id, { value: e.target.value })
                                }
                                placeholder="Value"
                                className={`w-full bg-transparent text-sm font-mono focus:outline-none placeholder:text-neutral-500 ${
                                  isDark ? 'text-white' : 'text-neutral-900'
                                }`}
                              />
                            </div>
                          ))}
                        </div>
                      )}
                  </motion.div>
                )}

                {/* 3. TODO FORMAT (Interactive checklist) */}
                {entryType === 'todo' && (
                  <motion.div
                    key="body-todo"
                    initial={{ opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -6 }}
                    transition={{ duration: 0.15 }}
                    className="space-y-3"
                  >
                    <div
                      ref={todoIconPickerRef}
                      className={`relative ${isSuggestionsActive ? 'z-50' : ''}`}
                      onClick={handleTitleBarClick}
                      onDoubleClick={handleTitleBarDoubleClick}
                      onTouchEnd={handleTitleBarTouchEnd}
                    >
                      <div className="flex items-center justify-between gap-2.5">
                        <input
                          ref={titleInputRef}
                          type="text"
                          value={title}
                          onChange={(e) => {
                            const val = e.target.value;
                            setTitle(val);
                            setShowTitleSuggestions(true);
                            setShowTodoIconPicker(false);
                            if (!isCustomTodoIconSelected) {
                              setTodoIcon(detectTodoIcon(val));
                            }
                          }}
                          onFocus={() => {
                            setShowTitleSuggestions(true);
                            setShowTodoIconPicker(false);
                          }}
                          onBlur={() => {
                            setTimeout(() => setShowTitleSuggestions(false), 220);
                          }}
                          onClick={handleTitleBarClick}
                          onDoubleClick={handleTitleBarDoubleClick}
                          onTouchEnd={handleTitleBarTouchEnd}
                          placeholder="Todo List Title..."
                          className={`w-full bg-transparent text-xl font-bold tracking-tight placeholder:text-neutral-600 focus:outline-none min-w-0 flex-1 ${
                            isDark ? 'text-white' : 'text-neutral-900'
                          }`}
                        />

                        {/* Icon option button at the right */}
                        <button
                          id="todo-icon-option-btn"
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            triggerHaptic('light');
                            setShowTitleSuggestions(false);
                            setShowTodoIconPicker((prev) => !prev);
                          }}
                          className={`w-9 h-9 rounded-2xl flex items-center justify-center shrink-0 active:scale-95 transition-all border cursor-pointer ${
                            showTodoIconPicker
                              ? isDark
                                ? 'bg-emerald-500/25 text-emerald-300 border-emerald-500/50'
                                : 'bg-emerald-100 text-emerald-700 border-emerald-300'
                              : isDark
                              ? 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30 hover:bg-emerald-500/25 shadow-xs'
                              : 'bg-emerald-50 text-emerald-600 border-emerald-200 hover:bg-emerald-100 shadow-xs'
                          }`}
                          title="Choose list icon"
                          aria-label="Choose list icon"
                          aria-expanded={showTodoIconPicker}
                        >
                          {(() => {
                            const effectiveIconId = todoIcon || detectTodoIcon(title);
                            const ActiveIcon = getTodoIconComponent(effectiveIconId, title);
                            return <ActiveIcon className="w-5 h-5 stroke-[2]" />;
                          })()}
                        </button>
                      </div>

                      {/* In-flow List Icon Picker (grows cleanly inside the drawer with zero clipping) */}
                      <AnimatePresence>
                        {showTodoIconPicker && (
                          <motion.div
                            initial={{ opacity: 0, height: 0 }}
                            animate={{ opacity: 1, height: 'auto' }}
                            exit={{ opacity: 0, height: 0 }}
                            transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
                            className="overflow-hidden"
                            onClick={(e) => e.stopPropagation()}
                          >
                            <div
                              className={`mt-2.5 p-2.5 rounded-2xl border ${
                                isDark
                                  ? 'bg-[#111111] border-white/10 text-white'
                                  : 'bg-[#faf6f0] border-[#ede4d8] text-neutral-900'
                              }`}
                            >
                              <div className="flex items-center justify-between px-1 pb-2">
                                <span className="text-[11px] font-medium text-neutral-500">
                                  List icon
                                </span>
                                <span className={`text-[11px] font-medium ${isDark ? 'text-emerald-400' : 'text-emerald-700'}`}>
                                  {TODO_ICON_OPTIONS.find((o) => o.id === (todoIcon || detectTodoIcon(title)))?.shortLabel || 'Checklist'}
                                </span>
                              </div>

                              <div className="grid grid-cols-5 sm:grid-cols-6 gap-1 max-h-48 overflow-y-auto no-scrollbar">
                                {TODO_ICON_OPTIONS.map((opt) => {
                                  const IconComp = opt.icon;
                                  const currentEffective = todoIcon || detectTodoIcon(title);
                                  const isSelected = currentEffective === opt.id;
                                  return (
                                    <button
                                      key={opt.id}
                                      type="button"
                                      onClick={(e) => {
                                        e.stopPropagation();
                                        triggerHaptic('selection');
                                        setTodoIcon(opt.id);
                                        setIsCustomTodoIconSelected(true);
                                        setShowTodoIconPicker(false);
                                      }}
                                      className={`flex flex-col items-center justify-center py-2 px-1 rounded-xl transition-colors cursor-pointer border ${
                                        isSelected
                                          ? isDark
                                            ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/40'
                                            : 'bg-emerald-50 text-emerald-700 border-emerald-300'
                                          : isDark
                                          ? 'text-neutral-400 hover:text-white hover:bg-white/[0.06] border-transparent'
                                          : 'text-neutral-600 hover:text-neutral-900 hover:bg-white border-transparent'
                                      }`}
                                      title={opt.name}
                                    >
                                      <IconComp className="w-4 h-4 stroke-[2]" />
                                      <span className="text-[9.5px] truncate max-w-full mt-1 font-medium select-none">
                                        {opt.shortLabel}
                                      </span>
                                    </button>
                                  );
                                })}
                              </div>
                            </div>
                          </motion.div>
                        )}
                      </AnimatePresence>

                      {/* Linked existing list indicator badge */}
                      {linkedExistingNote && (
                        <div className="flex items-center gap-1.5 pt-1.5 text-[11px] text-neutral-400">
                          <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse shrink-0" />
                          <span className="truncate">
                            Adding to list: <strong className={isDark ? 'text-white font-medium' : 'text-neutral-900 font-semibold'}>{linkedExistingNote.title}</strong>
                          </span>
                          <button
                            type="button"
                            onClick={handleUnlinkExistingNote}
                            className={`ml-1 text-[10px] px-1.5 py-0.5 rounded-md transition-colors ${
                              isDark ? 'bg-neutral-800 text-neutral-400 hover:text-white' : 'bg-neutral-200 text-neutral-600 hover:text-neutral-900'
                            }`}
                          >
                            New list
                          </button>
                        </div>
                      )}

                      {/* Suggestions popover for existing lists */}
                      <AnimatePresence>
                        {!linkedExistingNote && showTitleSuggestions && matchingExistingNotes.length > 0 && (
                          <motion.div
                            initial={{ opacity: 0, y: 4, scale: 0.98 }}
                            animate={{ opacity: 1, y: 0, scale: 1 }}
                            exit={{ opacity: 0, y: 2, scale: 0.98 }}
                            transition={{ duration: 0.15 }}
                            className={`absolute left-0 right-0 top-full mt-1.5 rounded-2xl p-1.5 shadow-[0_16px_36px_rgba(0,0,0,0.6)] border backdrop-blur-xl z-50 ${
                              isDark
                                ? 'bg-[#181818] border-neutral-800 text-neutral-200 shadow-black/70'
                                : 'bg-white border-neutral-200 text-neutral-800 shadow-neutral-300/80'
                            }`}
                          >
                            <div className="flex items-center justify-between px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wider text-neutral-400">
                              <span>{title.trim() ? 'Matching existing lists' : 'Existing lists'}</span>
                              <span className="text-[9px] text-neutral-500 lowercase font-normal">Tap to add tasks to it</span>
                            </div>
                            <div className="space-y-0.5 mt-0.5 max-h-40 overflow-y-auto no-scrollbar">
                              {matchingExistingNotes.map((note) => {
                                const count = note.todoItems?.length ?? parseTodoItemsFromNote(note).length;
                                return (
                                  <button
                                    key={`exist-todo-${note.id}`}
                                    type="button"
                                    onMouseDown={(e) => {
                                      e.preventDefault();
                                      handleSelectExistingNote(note);
                                    }}
                                    className={`w-full flex items-center justify-between px-2.5 py-2 rounded-xl text-left text-xs transition-colors ${
                                      isDark
                                        ? 'hover:bg-[#252525] text-neutral-200 hover:text-white'
                                        : 'hover:bg-neutral-100 text-neutral-800'
                                    }`}
                                  >
                                    <div className="flex items-center gap-2 min-w-0 flex-1">
                                      <div className={`w-5 h-5 rounded-md flex items-center justify-center shrink-0 ${
                                        isDark ? 'bg-emerald-500/20 text-emerald-400' : 'bg-emerald-50 text-emerald-600'
                                      }`}>
                                        <ListTodo className="w-3 h-3" />
                                      </div>
                                      <span className="truncate font-medium">{note.title}</span>
                                    </div>
                                    <span className="text-[10px] text-neutral-400 shrink-0 ml-2">
                                      {count > 0 ? `${count} ${count === 1 ? 'task' : 'tasks'}` : 'Empty list'}
                                    </span>
                                  </button>
                                );
                              })}
                            </div>
                          </motion.div>
                        )}
                      </AnimatePresence>
                    </div>

                    {/* Todo List Items (No split lines) */}
                    <div className="space-y-1.5 pt-1">
                      {todoItems.length === 0 ? (
                        <p className="text-xs py-4 text-center text-neutral-500">
                          No items yet. Type below to add tasks.
                        </p>
                      ) : (
                        <AnimatePresence initial={false}>
                          {todoItems.map((item) => (
                            <motion.div
                              key={`modal-todo-${item.id}`}
                              initial={{ opacity: 0, y: 6 }}
                              animate={{ opacity: 1, y: 0 }}
                              exit={{ opacity: 0, height: 0, overflow: 'hidden' }}
                              transition={{ duration: 0.18 }}
                              className={`flex items-center justify-between p-2.5 rounded-2xl transition-all border ${
                                isDark
                                  ? 'bg-[#121212] border-neutral-800/80 hover:bg-[#161616]'
                                  : 'bg-white border-[#ede4d8] hover:bg-[#faf6f0] shadow-xs'
                              }`}
                            >
                              <button
                                type="button"
                                onClick={() => handleToggleTodoItem(item.id)}
                                className="flex items-center gap-3 flex-1 text-left select-none"
                              >
                                <div
                                  className={`w-4 h-4 rounded-md flex items-center justify-center transition-colors ${
                                    item.completed
                                      ? isDark
                                        ? 'bg-white text-black'
                                        : 'bg-neutral-900 text-white'
                                      : isDark
                                      ? 'bg-[#282828]'
                                      : 'bg-neutral-300'
                                  }`}
                                >
                                  {item.completed && (
                                    <Check className="w-3 h-3 stroke-[3]" />
                                  )}
                                </div>
                                <span
                                  className={`text-xs ${
                                    item.completed
                                      ? 'line-through text-neutral-500'
                                      : isDark
                                      ? 'text-neutral-200'
                                      : 'text-neutral-800'
                                  }`}
                                >
                                  {item.text}
                                </span>
                              </button>

                              <button
                                type="button"
                                onClick={() => handleDeleteTodoItem(item.id)}
                                className="p-1 rounded-lg text-neutral-500 hover:text-red-400 transition-colors"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </motion.div>
                          ))}
                        </AnimatePresence>
                      )}
                    </div>
                  </motion.div>
                )}

                {/* 4. QUICK NOTE FORMAT */}
                {entryType === 'notes' && (
                  <motion.div
                    key="body-notes"
                    initial={{ opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -6 }}
                    transition={{ duration: 0.15 }}
                    className="space-y-3"
                  >
                    <div
                      className={`relative ${isSuggestionsActive ? 'z-40' : ''}`}
                      onClick={handleTitleBarClick}
                      onDoubleClick={handleTitleBarDoubleClick}
                      onTouchEnd={handleTitleBarTouchEnd}
                    >
                      <input
                        ref={titleInputRef}
                        type="text"
                        value={title}
                        onChange={(e) => {
                          setTitle(e.target.value);
                          setShowTitleSuggestions(true);
                        }}
                        onFocus={() => setShowTitleSuggestions(true)}
                        onBlur={() => {
                          setTimeout(() => setShowTitleSuggestions(false), 220);
                        }}
                        onClick={handleTitleBarClick}
                        onDoubleClick={handleTitleBarDoubleClick}
                        onTouchEnd={handleTitleBarTouchEnd}
                        placeholder="Title..."
                        className={`w-full bg-transparent text-xl font-bold tracking-tight placeholder:text-neutral-600 focus:outline-none ${
                          isDark ? 'text-white' : 'text-neutral-900'
                        }`}
                      />

                      {/* Linked existing note badge */}
                      {linkedExistingNote && (
                        <div className="flex items-center gap-1.5 pt-1.5 text-[11px] text-neutral-400">
                          <span className="w-1.5 h-1.5 rounded-full bg-sky-500 animate-pulse shrink-0" />
                          <span className="truncate">
                            Editing note: <strong className={isDark ? 'text-white font-medium' : 'text-neutral-900 font-semibold'}>{linkedExistingNote.title}</strong>
                          </span>
                          <button
                            type="button"
                            onClick={handleUnlinkExistingNote}
                            className={`ml-1 text-[10px] px-1.5 py-0.5 rounded-md transition-colors ${
                              isDark ? 'bg-neutral-800 text-neutral-400 hover:text-white' : 'bg-neutral-200 text-neutral-600 hover:text-neutral-900'
                            }`}
                          >
                            New note
                          </button>
                        </div>
                      )}

                      {/* Suggestions popover for existing notes */}
                      <AnimatePresence>
                        {!linkedExistingNote && showTitleSuggestions && matchingExistingNotes.length > 0 && (
                          <motion.div
                            initial={{ opacity: 0, y: 4, scale: 0.98 }}
                            animate={{ opacity: 1, y: 0, scale: 1 }}
                            exit={{ opacity: 0, y: 2, scale: 0.98 }}
                            transition={{ duration: 0.15 }}
                            className={`absolute left-0 right-0 top-full mt-1.5 rounded-2xl p-1.5 shadow-[0_16px_36px_rgba(0,0,0,0.6)] border backdrop-blur-xl z-50 ${
                              isDark
                                ? 'bg-[#181818] border-neutral-800 text-neutral-200 shadow-black/70'
                                : 'bg-white border-neutral-200 text-neutral-800 shadow-neutral-300/80'
                            }`}
                          >
                            <div className="flex items-center justify-between px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wider text-neutral-400">
                              <span>{title.trim() ? 'Matching existing notes' : 'Existing notes'}</span>
                              <span className="text-[9px] text-neutral-500 lowercase font-normal">Tap to edit</span>
                            </div>
                            <div className="space-y-0.5 mt-0.5 max-h-40 overflow-y-auto no-scrollbar">
                              {matchingExistingNotes.map((note) => (
                                <button
                                  key={`exist-note-${note.id}`}
                                  type="button"
                                  onMouseDown={(e) => {
                                    e.preventDefault();
                                    handleSelectExistingNote(note);
                                  }}
                                  className={`w-full flex items-center justify-between px-2.5 py-2 rounded-xl text-left text-xs transition-colors ${
                                    isDark
                                      ? 'hover:bg-[#252525] text-neutral-200 hover:text-white'
                                      : 'hover:bg-neutral-100 text-neutral-800'
                                  }`}
                                >
                                  <div className="flex items-center gap-2 min-w-0 flex-1">
                                    <div className={`w-5 h-5 rounded-md flex items-center justify-center shrink-0 ${
                                      isDark ? 'bg-sky-500/20 text-sky-400' : 'bg-sky-50 text-sky-600'
                                    }`}>
                                      <FileText className="w-3 h-3" />
                                    </div>
                                    <span className="truncate font-medium">{note.title}</span>
                                  </div>
                                </button>
                              ))}
                            </div>
                          </motion.div>
                        )}
                      </AnimatePresence>
                    </div>

                    {isMarkdownPreview ? (
                      <div
                        onClick={() => setIsMarkdownPreview(false)}
                        className={`w-full min-h-[140px] rounded-2xl p-3 text-[14.5px] leading-relaxed cursor-text space-y-1.5 border ${
                          isDark
                            ? 'bg-[#111111]/60 border-white/10 text-neutral-200'
                            : 'bg-[#faf6f0]/70 border-[#ede4d8] text-neutral-800'
                        }`}
                      >
                        {content.trim() ? (
                          content.split('\n').map((line, lIdx) => {
                            if (line.startsWith('### ')) {
                              return (
                                <h3 key={lIdx} className="text-base font-bold tracking-tight pt-1">
                                  {renderInlineMarkdown(line.slice(4), isDark)}
                                </h3>
                              );
                            }
                            if (line.startsWith('## ')) {
                              return (
                                <h2 key={lIdx} className="text-lg font-bold tracking-tight pt-1">
                                  {renderInlineMarkdown(line.slice(3), isDark)}
                                </h2>
                              );
                            }
                            if (line.startsWith('> ')) {
                              return (
                                <blockquote
                                  key={lIdx}
                                  className={`pl-3 border-l-2 italic ${
                                    isDark ? 'border-sky-400/50 text-neutral-400' : 'border-sky-600/50 text-neutral-600'
                                  }`}
                                >
                                  {renderInlineMarkdown(line.slice(2), isDark)}
                                </blockquote>
                              );
                            }
                            if (line.startsWith('- [x] ') || line.startsWith('- [X] ')) {
                              return (
                                <div key={lIdx} className="flex items-center gap-2 line-through text-neutral-500">
                                  <Check className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                                  <span>{renderInlineMarkdown(line.slice(6), isDark)}</span>
                                </div>
                              );
                            }
                            if (line.startsWith('- [ ] ')) {
                              return (
                                <div key={lIdx} className="flex items-center gap-2">
                                  <span className="w-3.5 h-3.5 rounded border border-neutral-500/60 shrink-0" />
                                  <span>{renderInlineMarkdown(line.slice(6), isDark)}</span>
                                </div>
                              );
                            }
                            if (line.startsWith('- ') || line.startsWith('* ')) {
                              return (
                                <div key={lIdx} className="flex items-start gap-2 pl-1">
                                  <span className="text-sky-400 mt-0.5">•</span>
                                  <span>{renderInlineMarkdown(line.slice(2), isDark)}</span>
                                </div>
                              );
                            }
                            if (!line.trim()) {
                              return <div key={lIdx} className="h-2" />;
                            }
                            return <p key={lIdx}>{renderInlineMarkdown(line, isDark)}</p>;
                          })
                        ) : (
                          <p className="text-neutral-500 text-sm italic">Nothing to preview yet. Tap to start writing...</p>
                        )}
                      </div>
                    ) : (
                      <textarea
                        ref={contentTextareaRef}
                        value={content}
                        onChange={(e) => {
                          setContent(e.target.value);
                          e.target.style.height = 'auto';
                          const minH = isExpanded ? 260 : 140;
                          const maxH = isExpanded ? 520 : 220;
                          e.target.style.height = `${Math.min(
                            Math.max(e.target.scrollHeight, minH),
                            maxH
                          )}px`;
                        }}
                        onKeyDown={handleContentKeyDown}
                        placeholder="Write your thoughts..."
                        rows={isExpanded ? 10 : attachedImages.length > 0 ? 4 : 6}
                        className={`w-full ${isExpanded ? 'min-h-[260px]' : 'min-h-[140px]'} bg-transparent text-[14.5px] placeholder:text-neutral-600 focus:outline-none resize-none leading-relaxed transition-[height] ${
                          isDark ? 'text-neutral-200' : 'text-neutral-700'
                        }`}
                      />
                    )}
                  </motion.div>
                )}
              </AnimatePresence>

              {/* ATTACHMENT PREVIEWS (Images, Documents, Voice Notes) */}
              {(attachedImages.length > 0 ||
                attachedDocs.length > 0 ||
                voiceNotes.length > 0 ||
                isRecordingAudio) && (
                <div className="space-y-3.5 pt-3 pb-1">
                  {/* 1. Attached Photos Gallery Preview */}
                  {attachedImages.length > 0 && (
                    <div className="space-y-2">
                      <div className="flex items-center justify-between">
                        <span
                          className={`text-[10.5px] font-semibold uppercase tracking-wider ${
                            isDark ? 'text-neutral-400' : 'text-neutral-500'
                          }`}
                        >
                          Attached Photos ({attachedImages.length})
                        </span>
                        <button
                          type="button"
                          onClick={() => fileInputRef.current?.click()}
                          className={`text-[11px] font-medium flex items-center gap-1 hover:underline ${
                            isDark ? 'text-sky-400' : 'text-sky-600'
                          }`}
                        >
                          <Plus className="w-3 h-3" />
                          <span>Add more</span>
                        </button>
                      </div>

                      <div
                        className={`grid gap-2 ${
                          attachedImages.length === 1
                            ? 'grid-cols-1'
                            : attachedImages.length === 2
                            ? 'grid-cols-2'
                            : 'grid-cols-2 sm:grid-cols-3'
                        }`}
                      >
                        {attachedImages.map((imgSrc, idx) => (
                          <div
                            key={`attached-img-${idx}`}
                            onClick={() => setLightboxImg(imgSrc)}
                            className={`relative rounded-2xl overflow-hidden border shadow-xs group aspect-video flex items-center justify-center cursor-pointer ${
                              isDark
                                ? 'bg-[#141414] border-neutral-800/80'
                                : 'bg-neutral-50/50 border-neutral-200/40'
                            }`}
                          >
                            <img
                              src={imgSrc}
                              alt={`Attached note visual ${idx + 1}`}
                              className="w-full h-full object-cover rounded-2xl transition-transform duration-300 group-hover:scale-105"
                            />
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                handleDeletePhoto(idx);
                              }}
                              className="absolute top-2 right-2 w-7 h-7 rounded-full bg-black/75 hover:bg-red-600 text-white backdrop-blur-md flex items-center justify-center shadow-lg transition-all active:scale-90 z-10"
                              title="Delete photo"
                              aria-label={`Delete photo ${idx + 1}`}
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                            <div className="absolute bottom-1.5 left-2 px-1.5 py-0.5 rounded-md bg-black/60 backdrop-blur-sm text-[10px] font-medium text-white/90">
                              #{idx + 1}
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* 2. Attached Documents Preview */}
                  {attachedDocs.length > 0 && (
                    <div className="space-y-2">
                      <div className="flex items-center justify-between">
                        <span
                          className={`text-[10.5px] font-semibold uppercase tracking-wider ${
                            isDark ? 'text-neutral-400' : 'text-neutral-500'
                          }`}
                        >
                          Attached Documents ({attachedDocs.length})
                        </span>
                        <button
                          type="button"
                          onClick={() => docInputRef.current?.click()}
                          className={`text-[11px] font-medium flex items-center gap-1 hover:underline ${
                            isDark ? 'text-indigo-400' : 'text-indigo-600'
                          }`}
                        >
                          <Plus className="w-3 h-3" />
                          <span>Add more</span>
                        </button>
                      </div>

                      <div className="space-y-1.5">
                        {attachedDocs.map((doc) => (
                          <div
                            key={doc.id}
                            className={`p-2.5 rounded-2xl border flex items-center justify-between gap-3 transition-colors ${
                              isDark
                                ? 'bg-[#181818] border-neutral-800 text-white'
                                : 'bg-white border-neutral-200 text-neutral-900 shadow-xs'
                            }`}
                          >
                            <div className="flex items-center gap-2.5 min-w-0">
                              <div
                                className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 ${
                                  isDark
                                    ? 'bg-indigo-950/40 text-indigo-400'
                                    : 'bg-indigo-50 text-indigo-600'
                                }`}
                              >
                                <FileText className="w-4 h-4" />
                              </div>
                              <div className="min-w-0">
                                <p className="text-xs font-semibold truncate leading-tight">
                                  {doc.name}
                                </p>
                                <p className="text-[10px] text-neutral-400 font-mono">
                                  {doc.size || 'Document'}
                                </p>
                              </div>
                            </div>

                            <div className="flex items-center gap-1 shrink-0">
                              {doc.dataUrl && (
                                <a
                                  href={doc.dataUrl}
                                  download={doc.name}
                                  className={`p-1.5 rounded-lg transition-colors ${
                                    isDark
                                      ? 'text-neutral-400 hover:text-white hover:bg-neutral-800'
                                      : 'text-neutral-500 hover:text-neutral-900 hover:bg-neutral-100'
                                  }`}
                                  title="Download document"
                                >
                                  <Download className="w-3.5 h-3.5" />
                                </a>
                              )}
                              <button
                                type="button"
                                onClick={() => handleDeleteDoc(doc.id)}
                                className="p-1.5 rounded-lg text-neutral-400 hover:text-red-400 hover:bg-neutral-800/40 transition-colors"
                                title="Remove document"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* 2. Recording in progress indicator */}
                  {isRecordingAudio && (
                    <div
                      className={`p-3.5 rounded-2xl border flex items-center justify-between transition-colors ${
                        isDark
                          ? 'bg-red-950/20 border-red-500/30 text-white'
                          : 'bg-red-50 border-red-200 text-neutral-900'
                      }`}
                    >
                      <div className="flex items-center gap-2.5">
                        <div className="w-3 h-3 rounded-full bg-red-500 animate-ping shrink-0" />
                        <div className="flex flex-col">
                          <span className="text-xs font-semibold text-red-400">
                            Recording Voice Note...
                          </span>
                          <span className="text-[11px] font-mono opacity-80">
                            {Math.floor(recordingDuration / 60)}:
                            {(recordingDuration % 60).toString().padStart(2, '0')}
                          </span>
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={cancelVoiceRecording}
                          className={`px-3 py-1.5 rounded-xl text-xs font-medium transition-colors ${
                            isDark
                              ? 'bg-neutral-800 hover:bg-neutral-700 text-neutral-300'
                              : 'bg-neutral-200 text-neutral-700'
                          }`}
                        >
                          Cancel
                        </button>
                        <button
                          type="button"
                          onClick={stopVoiceRecording}
                          className="px-3.5 py-1.5 rounded-xl bg-red-500 hover:bg-red-600 text-white text-xs font-semibold shadow-md active:scale-95 transition-all flex items-center gap-1.5"
                        >
                          <Square className="w-3 h-3 fill-current" />
                          <span>Done</span>
                        </button>
                      </div>
                    </div>
                  )}

                  {/* 3. Playable Voice Notes List */}
                  {voiceNotes.length > 0 && !isRecordingAudio && (
                    <div className="space-y-2">
                      <div className="flex items-center justify-between">
                        <span
                          className={`text-[10.5px] font-semibold uppercase tracking-wider ${
                            isDark ? 'text-neutral-400' : 'text-neutral-500'
                          }`}
                        >
                          Voice Notes ({voiceNotes.length})
                        </span>
                        <button
                          type="button"
                          onClick={startVoiceRecording}
                          className={`text-[11px] font-medium flex items-center gap-1 hover:underline ${
                            isDark ? 'text-emerald-400' : 'text-emerald-600'
                          }`}
                        >
                          <Plus className="w-3 h-3" />
                          <span>Record another</span>
                        </button>
                      </div>

                      <div className="space-y-2">
                        {voiceNotes.map((vn, index) => {
                          const isThisPlaying = activePlayingId === vn.id;
                          return (
                            <div
                              key={vn.id ? `modal-vn-${vn.id}-${index}` : `modal-vn-${index}`}
                              className={`p-3 rounded-2xl border flex items-center gap-3 transition-colors ${
                                isDark
                                  ? 'bg-[#181818] border-neutral-800 text-white'
                                  : 'bg-white border-neutral-200 text-neutral-900 shadow-sm'
                              }`}
                            >
                              {/* Play/Pause Button */}
                              <button
                                type="button"
                                onClick={() => togglePlayVoiceNote(vn)}
                                className={`w-9 h-9 rounded-full flex items-center justify-center shrink-0 active:scale-95 transition-all shadow-sm ${
                                  isThisPlaying
                                    ? 'bg-emerald-500 text-white shadow-emerald-500/20 shadow-md'
                                    : isDark
                                    ? 'bg-[#262626] hover:bg-[#303030] text-emerald-400'
                                    : 'bg-emerald-50 hover:bg-emerald-100 text-emerald-600'
                                }`}
                                title={isThisPlaying ? 'Pause voice note' : 'Play voice note'}
                                aria-label={isThisPlaying ? 'Pause voice note' : 'Play voice note'}
                              >
                                {isThisPlaying ? (
                                  <Pause className="w-4 h-4 fill-current" />
                                ) : (
                                  <Play className="w-4 h-4 fill-current ml-0.5" />
                                )}
                              </button>

                              {/* Voice Memo Info & Animated Waveform */}
                              <div className="flex-1 min-w-0">
                                <div className="flex items-center justify-between mb-1">
                                  <span className="text-xs font-semibold tracking-tight truncate flex items-center gap-1.5">
                                    <Mic className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                                    <span className="truncate">{vn.name || `Voice Note ${index + 1}`}</span>
                                  </span>
                                  <span className="text-[11px] font-mono text-neutral-400 shrink-0 ml-2">
                                    {isThisPlaying
                                      ? `${Math.floor(playbackTime / 60)}:${(playbackTime % 60)
                                          .toString()
                                          .padStart(2, '0')} / ${vn.duration || '0:15'}`
                                      : vn.duration || '0:15'}
                                  </span>
                                </div>

                                {/* Dynamic waveform bars */}
                                <div className="flex items-center gap-1 h-3.5">
                                  {[30, 65, 90, 50, 25, 75, 85, 45, 60, 35, 80, 55, 30, 70, 95, 60, 40, 75].map(
                                    (heightPercent, barIdx) => (
                                      <div
                                        key={`modal-vn-bar-${index}-${barIdx}`}
                                        className={`flex-1 rounded-full transition-all duration-150 ${
                                          isThisPlaying
                                            ? 'bg-emerald-400'
                                            : isDark
                                            ? 'bg-neutral-700'
                                            : 'bg-neutral-300'
                                        }`}
                                        style={{
                                          height: isThisPlaying
                                            ? `${Math.max(
                                                20,
                                                Math.min(
                                                  100,
                                                  heightPercent *
                                                    (0.35 +
                                                      Math.abs(
                                                        Math.sin(barIdx * 0.8 + playbackTime * 4)
                                                      ) *
                                                        0.7)
                                                )
                                              )}%`
                                            : `${Math.max(25, heightPercent * 0.45)}%`,
                                        }}
                                      />
                                    )
                                  )}
                                </div>
                              </div>

                              {/* Delete Voice Note Button */}
                              <button
                                type="button"
                                onClick={() => handleDeleteVoiceNote(vn.id)}
                                className="p-1.5 rounded-lg text-neutral-400 hover:text-red-400 hover:bg-neutral-800/40 transition-colors shrink-0"
                                title="Delete voice note"
                                aria-label="Delete voice note"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Hidden file input for uploading images */}
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              multiple
              onChange={handleImageFilesChange}
              className="hidden"
            />

            {/* Hidden file input for uploading documents */}
            <input
              ref={docInputRef}
              type="file"
              accept=".pdf,.doc,.docx,.txt,.csv,.xls,.xlsx,application/pdf"
              multiple
              onChange={handleDocFilesChange}
              className="hidden"
            />

            {/* SINGLE UNIFIED MINIMAL BOTTOM BAR (Notes mode) OR FLOATING ACTION BAR (Todo / Safe modes) */}
            {entryType === 'notes' ? (
              <div className="pt-2 pb-0.5 space-y-1.5 relative z-30 select-none">
                {/* Quiet status line: bottom-left word/char count + dictation notice */}
                <div className="flex items-center justify-between gap-2 px-1">
                  <div className="flex items-center gap-1.5 text-[10.5px] font-medium text-neutral-500 tabular-nums">
                    <span>{wordCount} {wordCount === 1 ? 'word' : 'words'}</span>
                    <span aria-hidden="true">·</span>
                    <span>{charCount} chars</span>
                    {wordCount > 10 && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span>{readTimeMin} min read</span>
                      </>
                    )}
                  </div>
                  {isListeningSpeech && (
                    <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[10px] font-medium bg-emerald-500/15 text-emerald-400">
                      <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-ping" />
                      Listening
                    </span>
                  )}
                  {speechNotice && !isListeningSpeech && (
                    <span className="text-[10px] text-neutral-400 truncate max-w-[160px]">
                      {speechNotice}
                    </span>
                  )}
                </div>

                {/* Single Unified Bottom Bar */}
                <div className="relative">
                  <div
                    className={`flex items-center justify-between gap-1 px-1.5 py-1 rounded-2xl border backdrop-blur-xl ${
                      isDark
                        ? 'bg-[#111111]/95 border-white/10'
                        : 'bg-[#faf6f0]/95 border-[#ede4d8]'
                    }`}
                  >
                    {/* Left: Formatting actions */}
                    <div className="flex items-center gap-0.5 overflow-x-auto no-scrollbar min-w-0">
                      <button
                        type="button"
                        onClick={() => {
                          setIsMarkdownPreview(false);
                          insertMarkdown('**', '**');
                        }}
                        className={`w-7 h-7 rounded-xl flex items-center justify-center shrink-0 transition-colors cursor-pointer ${
                          isDark
                            ? 'hover:bg-[#1f1f1f] text-neutral-300 hover:text-white'
                            : 'hover:bg-white text-neutral-600 hover:text-neutral-900'
                        }`}
                        title="Bold (**text**)"
                        aria-label="Bold"
                      >
                        <Bold className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setIsMarkdownPreview(false);
                          insertMarkdown('*', '*');
                        }}
                        className={`w-7 h-7 rounded-xl flex items-center justify-center shrink-0 transition-colors cursor-pointer ${
                          isDark
                            ? 'hover:bg-[#1f1f1f] text-neutral-300 hover:text-white'
                            : 'hover:bg-white text-neutral-600 hover:text-neutral-900'
                        }`}
                        title="Italic (*text*)"
                        aria-label="Italic"
                      >
                        <Italic className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setIsMarkdownPreview(false);
                          insertMarkdown('### ');
                        }}
                        className={`w-7 h-7 rounded-xl flex items-center justify-center shrink-0 transition-colors cursor-pointer ${
                          isDark
                            ? 'hover:bg-[#1f1f1f] text-neutral-300 hover:text-white'
                            : 'hover:bg-white text-neutral-600 hover:text-neutral-900'
                        }`}
                        title="Heading (### )"
                        aria-label="Heading"
                      >
                        <Heading className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setIsMarkdownPreview(false);
                          insertMarkdown('- ');
                        }}
                        className={`w-7 h-7 rounded-xl flex items-center justify-center shrink-0 transition-colors cursor-pointer ${
                          isDark
                            ? 'hover:bg-[#1f1f1f] text-neutral-300 hover:text-white'
                            : 'hover:bg-white text-neutral-600 hover:text-neutral-900'
                        }`}
                        title="Bullet List (- )"
                        aria-label="Bullet list"
                      >
                        <List className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setIsMarkdownPreview(false);
                          insertMarkdown('`', '`');
                        }}
                        className={`w-7 h-7 rounded-xl flex items-center justify-center shrink-0 transition-colors cursor-pointer ${
                          isDark
                            ? 'hover:bg-[#1f1f1f] text-neutral-300 hover:text-white'
                            : 'hover:bg-white text-neutral-600 hover:text-neutral-900'
                        }`}
                        title="Code (`code`)"
                        aria-label="Inline code"
                      >
                        <Code className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setIsMarkdownPreview(false);
                          insertMarkdown('> ');
                        }}
                        className={`w-7 h-7 rounded-xl flex items-center justify-center shrink-0 transition-colors cursor-pointer ${
                          isDark
                            ? 'hover:bg-[#1f1f1f] text-neutral-300 hover:text-white'
                            : 'hover:bg-white text-neutral-600 hover:text-neutral-900'
                        }`}
                        title="Quote (> )"
                        aria-label="Quote"
                      >
                        <Quote className="w-3.5 h-3.5" />
                      </button>
                    </div>

                    {/* Right: Preview, Insert (+), Dictate (Mic), Expand */}
                    <div className="flex items-center gap-0.5 shrink-0 pl-1">
                      <div
                        className={`w-[1px] h-4 mr-1 rounded-full ${
                          isDark ? 'bg-white/12' : 'bg-[#ede4d8]'
                        }`}
                      />

                      <button
                        type="button"
                        onClick={() => {
                          triggerHaptic('light');
                          setIsMarkdownPreview((prev) => !prev);
                        }}
                        className={`w-7 h-7 rounded-xl flex items-center justify-center transition-colors cursor-pointer ${
                          isMarkdownPreview
                            ? isDark
                              ? 'bg-[#1f1f1f] text-sky-400'
                              : 'bg-white text-sky-600 shadow-2xs'
                            : isDark
                            ? 'hover:bg-[#1f1f1f] text-neutral-400 hover:text-white'
                            : 'hover:bg-white text-neutral-500 hover:text-neutral-900'
                        }`}
                        title={isMarkdownPreview ? 'Edit markdown' : 'Preview formatted note'}
                        aria-label={isMarkdownPreview ? 'Edit markdown' : 'Preview formatted note'}
                      >
                        {isMarkdownPreview ? (
                          <PenLine className="w-3.5 h-3.5" />
                        ) : (
                          <Eye className="w-3.5 h-3.5" />
                        )}
                      </button>

                      <button
                        ref={plusBtnRef}
                        id="drawer-plus-btn"
                        type="button"
                        onClick={() => {
                          triggerHaptic('selection');
                          setIsPlusMenuOpen((prev) => !prev);
                        }}
                        className={`w-7 h-7 rounded-xl flex items-center justify-center transition-all cursor-pointer active:scale-90 ${
                          isPlusMenuOpen
                            ? isDark
                              ? 'bg-[#38a3c2] text-black rotate-45'
                              : 'bg-[#1a5d74] text-white rotate-45'
                            : isDark
                            ? 'hover:bg-[#1f1f1f] text-[#38a3c2]'
                            : 'hover:bg-white text-[#1a5d74]'
                        }`}
                        aria-label="Insert and media menu"
                        title="Insert photo, doc, timestamp, checkbox or voice"
                      >
                        <Plus className="w-3.5 h-3.5 transition-transform duration-200" />
                      </button>

                      <button
                        id="drawer-mic-btn"
                        type="button"
                        onClick={handleToggleSpeechToText}
                        className={`w-7 h-7 rounded-xl flex items-center justify-center transition-all cursor-pointer active:scale-90 ${
                          isListeningSpeech
                            ? 'bg-emerald-500 text-white animate-pulse shadow-sm shadow-emerald-500/40'
                            : isDark
                            ? 'hover:bg-[#1f1f1f] text-[#38a3c2]'
                            : 'hover:bg-white text-[#1a5d74]'
                        }`}
                        aria-label="Speech to text"
                        title={isListeningSpeech ? 'Stop dictation' : 'Speech to text (dictate)'}
                      >
                        {isListeningSpeech ? (
                          <MicOff className="w-3.5 h-3.5" />
                        ) : (
                          <Mic className="w-3.5 h-3.5" />
                        )}
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          triggerHaptic('light');
                          setIsExpanded((prev) => !prev);
                        }}
                        className={`w-7 h-7 rounded-xl flex items-center justify-center transition-colors cursor-pointer ${
                          isExpanded
                            ? isDark
                              ? 'bg-[#1f1f1f] text-[#38a3c2]'
                              : 'bg-white text-[#1a5d74] shadow-2xs'
                            : isDark
                            ? 'hover:bg-[#1f1f1f] text-neutral-400 hover:text-white'
                            : 'hover:bg-white text-neutral-500 hover:text-neutral-900'
                        }`}
                        title={isExpanded ? 'Compact height' : 'Expand height'}
                        aria-label={isExpanded ? 'Compact height' : 'Expand height'}
                      >
                        {isExpanded ? (
                          <Minimize2 className="w-3.5 h-3.5" />
                        ) : (
                          <Maximize2 className="w-3.5 h-3.5" />
                        )}
                      </button>
                    </div>
                  </div>

                  {/* '+' Popup Menu opening upward above unified bottom bar */}
                  <AnimatePresence>
                    {isPlusMenuOpen && (
                      <>
                        <div
                          className="fixed inset-0 z-40"
                          onClick={() => setIsPlusMenuOpen(false)}
                        />
                        <motion.div
                          ref={plusMenuRef}
                          initial={{ opacity: 0, y: 8, scale: 0.96 }}
                          animate={{ opacity: 1, y: 0, scale: 1 }}
                          exit={{ opacity: 0, y: 8, scale: 0.96 }}
                          transition={{ duration: 0.15, ease: [0.16, 1, 0.3, 1] }}
                          className={`absolute bottom-full right-0 mb-2 w-52 rounded-2xl p-1.5 shadow-[0_16px_40px_rgba(0,0,0,0.65)] z-50 border backdrop-blur-2xl ${
                            isDark
                              ? 'bg-[#111111]/98 border-white/12 text-[#fbfaf7] shadow-black/70'
                              : 'bg-[#fcf8f2]/98 border-[#ede4d8] text-[#1a5d74] shadow-neutral-200/80'
                          }`}
                        >
                          <div
                            className={`text-[10px] font-semibold uppercase tracking-wider px-2.5 py-1 ${
                              isDark ? 'text-[#38a3c2]' : 'text-[#1a5d74]'
                            }`}
                          >
                            Insert & Media
                          </div>

                          <button
                            type="button"
                            onClick={() => {
                              setIsPlusMenuOpen(false);
                              triggerHaptic('selection');
                              fileInputRef.current?.click();
                            }}
                            className={`w-full flex items-center gap-2.5 px-2.5 py-2 rounded-xl text-xs transition-colors ${
                              isDark ? 'hover:bg-[#1a1a1a] text-[#fbfaf7]' : 'hover:bg-[#ede4d8] text-neutral-800'
                            }`}
                          >
                            <div className={`w-6 h-6 rounded-lg flex items-center justify-center ${isDark ? 'bg-sky-500/15 text-sky-400' : 'bg-sky-50 text-sky-600'}`}>
                              <ImageIcon className="w-3.5 h-3.5" />
                            </div>
                            <span className="font-medium">Attach Photo</span>
                          </button>

                          <button
                            type="button"
                            onClick={() => {
                              setIsPlusMenuOpen(false);
                              triggerHaptic('selection');
                              docInputRef.current?.click();
                            }}
                            className={`w-full flex items-center gap-2.5 px-2.5 py-2 rounded-xl text-xs transition-colors ${
                              isDark ? 'hover:bg-[#1a1a1a] text-[#fbfaf7]' : 'hover:bg-[#ede4d8] text-neutral-800'
                            }`}
                          >
                            <div className={`w-6 h-6 rounded-lg flex items-center justify-center ${isDark ? 'bg-indigo-500/15 text-indigo-400' : 'bg-indigo-50 text-indigo-600'}`}>
                              <FileText className="w-3.5 h-3.5" />
                            </div>
                            <span className="font-medium">Attach Document</span>
                          </button>

                          <button
                            type="button"
                            onClick={() => {
                              setIsPlusMenuOpen(false);
                              handleInsertTimestamp();
                            }}
                            className={`w-full flex items-center gap-2.5 px-2.5 py-2 rounded-xl text-xs transition-colors ${
                              isDark ? 'hover:bg-[#1a1a1a] text-[#fbfaf7]' : 'hover:bg-[#ede4d8] text-neutral-800'
                            }`}
                          >
                            <div className={`w-6 h-6 rounded-lg flex items-center justify-center ${isDark ? 'bg-amber-500/15 text-amber-400' : 'bg-amber-50 text-amber-600'}`}>
                              <Clock className="w-3.5 h-3.5" />
                            </div>
                            <span className="font-medium">Insert Timestamp</span>
                          </button>

                          <button
                            type="button"
                            onClick={() => {
                              setIsPlusMenuOpen(false);
                              setIsMarkdownPreview(false);
                              handleInsertChecklist();
                            }}
                            className={`w-full flex items-center gap-2.5 px-2.5 py-2 rounded-xl text-xs transition-colors ${
                              isDark ? 'hover:bg-[#1a1a1a] text-[#fbfaf7]' : 'hover:bg-[#ede4d8] text-neutral-800'
                            }`}
                          >
                            <div className={`w-6 h-6 rounded-lg flex items-center justify-center ${isDark ? 'bg-emerald-500/15 text-emerald-400' : 'bg-emerald-50 text-emerald-600'}`}>
                              <ListTodo className="w-3.5 h-3.5" />
                            </div>
                            <span className="font-medium">Insert Checkbox</span>
                          </button>

                          <button
                            type="button"
                            onClick={() => {
                              startVoiceRecording();
                            }}
                            className={`w-full flex items-center gap-2.5 px-2.5 py-2 rounded-xl text-xs transition-colors ${
                              isDark ? 'hover:bg-[#1a1a1a] text-[#fbfaf7]' : 'hover:bg-[#ede4d8] text-neutral-800'
                            }`}
                          >
                            <div className={`w-6 h-6 rounded-lg flex items-center justify-center ${isDark ? 'bg-rose-500/15 text-rose-400' : 'bg-rose-50 text-rose-600'}`}>
                              <Mic className="w-3.5 h-3.5" />
                            </div>
                            <span className="font-medium">Record Voice Note</span>
                          </button>
                        </motion.div>
                      </>
                    )}
                  </AnimatePresence>
                </div>
              </div>
            ) : (
            <div className={`pt-3 pb-1 flex flex-col items-center justify-center relative ${
              isPlusMenuOpen ? 'z-40' : 'z-10'
            }`}>
              {/* Speech-to-text dictation status notification pill */}
              <AnimatePresence>
                {isListeningSpeech && (
                  <motion.div
                    initial={{ opacity: 0, y: 5 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: 5 }}
                    className={`mb-2 px-3.5 py-1.5 rounded-full flex items-center gap-2 text-xs font-medium shadow-lg border ${
                      isDark
                        ? 'bg-[#1e1e1e] border-emerald-500/50 text-emerald-400 shadow-emerald-950/40'
                        : 'bg-white border-emerald-300 text-emerald-700 shadow-emerald-100'
                    }`}
                  >
                    <span className="w-2 h-2 rounded-full bg-emerald-500 animate-ping" />
                    <span>Listening... Speak to dictate</span>
                  </motion.div>
                )}
                {speechNotice && !isListeningSpeech && (
                  <motion.div
                    initial={{ opacity: 0, y: 5 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: 5 }}
                    className={`mb-2 px-3 py-1 rounded-full text-[11px] shadow-sm ${
                      isDark
                        ? 'bg-neutral-800 text-neutral-300 border border-neutral-700'
                        : 'bg-neutral-100 text-neutral-700 border border-neutral-200'
                    }`}
                  >
                    {speechNotice}
                  </motion.div>
                )}
              </AnimatePresence>

              {/* '+' Popup Menu for options like photo, timestamp, checklist, voice note */}
              <AnimatePresence>
                {isPlusMenuOpen && entryType !== 'todo' && (
                  <>
                    <div
                      className="fixed inset-0 z-40"
                      onClick={() => setIsPlusMenuOpen(false)}
                    />
                    <motion.div
                      ref={plusMenuRef}
                      initial={{ opacity: 0, y: 10, scale: 0.94 }}
                      animate={{ opacity: 1, y: 0, scale: 1 }}
                      exit={{ opacity: 0, y: 8, scale: 0.94 }}
                      transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
                      className={`absolute bottom-16 w-52 rounded-2xl p-1.5 shadow-[0_16px_40px_rgba(0,0,0,0.6)] z-50 border backdrop-blur-2xl ${
                        isDark
                          ? 'bg-[#111111]/98 border-white/12 text-[#fbfaf7] shadow-black/60'
                          : 'bg-[#fcf8f2]/98 border-[#ede4d8] text-[#1a5d74] shadow-neutral-200/80'
                      }`}
                    >
                      <div
                        className={`text-[10px] font-semibold uppercase tracking-wider px-2.5 py-1 ${
                          isDark ? 'text-[#38a3c2]' : 'text-[#1a5d74]'
                        }`}
                      >
                        Insert & Media
                      </div>

                    {/* Attach Photo option */}
                    <button
                      type="button"
                      onClick={() => {
                        setIsPlusMenuOpen(false);
                        triggerHaptic('selection');
                        fileInputRef.current?.click();
                      }}
                      className={`w-full flex items-center gap-2.5 px-2.5 py-2 rounded-xl text-xs transition-colors ${
                        isDark
                          ? 'hover:bg-[#1a1a1a] text-[#fbfaf7]'
                          : 'hover:bg-[#ede4d8] text-neutral-800'
                      }`}
                    >
                      <div
                        className={`w-6 h-6 rounded-lg flex items-center justify-center ${
                          isDark ? 'bg-sky-500/15 text-sky-400' : 'bg-sky-50 text-sky-600'
                        }`}
                      >
                        <ImageIcon className="w-3.5 h-3.5" />
                      </div>
                      <span className="font-medium">Attach Photo</span>
                    </button>

                    {/* Attach Document option */}
                    <button
                      type="button"
                      onClick={() => {
                        setIsPlusMenuOpen(false);
                        triggerHaptic('selection');
                        docInputRef.current?.click();
                      }}
                      className={`w-full flex items-center gap-2.5 px-2.5 py-2 rounded-xl text-xs transition-colors ${
                        isDark
                          ? 'hover:bg-[#1a1a1a] text-[#fbfaf7]'
                          : 'hover:bg-[#ede4d8] text-neutral-800'
                      }`}
                    >
                      <div
                        className={`w-6 h-6 rounded-lg flex items-center justify-center ${
                          isDark ? 'bg-indigo-500/15 text-indigo-400' : 'bg-indigo-50 text-indigo-600'
                        }`}
                      >
                        <FileText className="w-3.5 h-3.5" />
                      </div>
                      <span className="font-medium">Attach Document</span>
                    </button>

                    {/* Insert Timestamp option */}
                    <button
                      type="button"
                      onClick={() => {
                        setIsPlusMenuOpen(false);
                        handleInsertTimestamp();
                      }}
                      className={`w-full flex items-center gap-2.5 px-2.5 py-2 rounded-xl text-xs transition-colors ${
                        isDark
                          ? 'hover:bg-[#1a1a1a] text-[#fbfaf7]'
                          : 'hover:bg-[#ede4d8] text-neutral-800'
                      }`}
                    >
                      <div
                        className={`w-6 h-6 rounded-lg flex items-center justify-center ${
                          isDark ? 'bg-amber-500/15 text-amber-400' : 'bg-amber-50 text-amber-600'
                        }`}
                      >
                        <Clock className="w-3.5 h-3.5" />
                      </div>
                      <span className="font-medium">Insert Timestamp</span>
                    </button>

                    {/* Checklist / Task option */}
                    <button
                      type="button"
                      onClick={() => {
                        setIsPlusMenuOpen(false);
                        handleInsertChecklist();
                      }}
                      className={`w-full flex items-center gap-2.5 px-2.5 py-2 rounded-xl text-xs transition-colors ${
                        isDark
                          ? 'hover:bg-[#1a1a1a] text-[#fbfaf7]'
                          : 'hover:bg-[#ede4d8] text-neutral-800'
                      }`}
                    >
                      <div
                        className={`w-6 h-6 rounded-lg flex items-center justify-center ${
                          isDark ? 'bg-emerald-500/15 text-emerald-400' : 'bg-emerald-50 text-emerald-600'
                        }`}
                      >
                        <ListTodo className="w-3.5 h-3.5" />
                      </div>
                      <span className="font-medium">
                        {entryType === 'todo' ? 'Add Checklist Item' : 'Insert Checkbox'}
                      </span>
                    </button>

                    {/* Voice note option (Records audio voice note) */}
                    <button
                      type="button"
                      onClick={() => {
                        startVoiceRecording();
                      }}
                      className={`w-full flex items-center gap-2.5 px-2.5 py-2 rounded-xl text-xs transition-colors ${
                        isDark
                          ? 'hover:bg-[#1a1a1a] text-[#fbfaf7]'
                          : 'hover:bg-[#ede4d8] text-neutral-800'
                      }`}
                    >
                      <div
                        className={`w-6 h-6 rounded-lg flex items-center justify-center ${
                          isDark ? 'bg-rose-500/15 text-rose-400' : 'bg-rose-50 text-rose-600'
                        }`}
                      >
                        <Mic className="w-3.5 h-3.5" />
                      </div>
                      <span className="font-medium">Record Voice Note</span>
                    </button>
                  </motion.div>
                </>
              )}
            </AnimatePresence>

            {/* Floating Action Bar Pill */}
            <motion.div
              layout
              transition={{ type: 'spring', stiffness: 360, damping: 28 }}
              className={`flex items-center gap-2 px-2.5 py-1.5 rounded-full backdrop-blur-2xl shadow-[0_8px_24px_rgba(0,0,0,0.3)] border transition-all ${
                entryType === 'todo'
                  ? 'w-full max-w-sm sm:max-w-md mx-auto'
                  : 'w-auto'
              } ${
                isDark
                  ? 'bg-[#111111]/95 border-white/12 text-[#fbfaf7] shadow-black/40'
                  : 'bg-[#fcf8f2]/95 border-[#ede4d8] text-[#1a5d74] shadow-neutral-200/80'
              }`}
            >
              {/* '+' button: adds task in Todo mode, or toggles options menu in other modes */}
              <button
                ref={plusBtnRef}
                id="drawer-plus-btn"
                type="button"
                onClick={() => {
                  if (entryType === 'todo') {
                    if (newTodoInput.trim()) {
                      handleAddTodoItem();
                    } else {
                      triggerHaptic('selection');
                      todoFloatingInputRef.current?.focus();
                    }
                  } else {
                    triggerHaptic('selection');
                    setIsPlusMenuOpen((prev) => !prev);
                  }
                }}
                className={`w-9 h-9 rounded-full flex items-center justify-center shrink-0 active:scale-90 transition-all ${
                  entryType === 'todo'
                    ? newTodoInput.trim()
                      ? isDark
                        ? 'bg-[#38a3c2] text-black shadow-xs hover:bg-[#38a3c2]/90'
                        : 'bg-[#1a5d74] text-white shadow-xs hover:bg-[#154a5c]'
                      : isDark
                      ? 'bg-[#1a1a1a] hover:bg-[#222222] text-[#38a3c2]'
                      : 'bg-[#faf6f0] hover:bg-[#ede4d8] text-[#1a5d74]'
                    : isPlusMenuOpen
                    ? isDark
                      ? 'bg-[#38a3c2] text-black rotate-45'
                      : 'bg-[#1a5d74] text-white rotate-45'
                    : isDark
                    ? 'bg-[#1a1a1a] hover:bg-[#222222] text-[#38a3c2]'
                    : 'bg-[#faf6f0] hover:bg-[#ede4d8] text-[#1a5d74]'
                }`}
                aria-label={entryType === 'todo' ? "Add task" : "Add options menu"}
                title={entryType === 'todo' ? "Add task" : "Insert & Media menu"}
              >
                <Plus className="w-4 h-4 transition-transform duration-200" />
              </button>

                {/* Animated task input text box between '+' and 'mic' for Todo drawer */}
                {entryType === 'todo' ? (
                  <motion.div
                    key="todo-task-floating-input"
                    initial={{ opacity: 0, scale: 0.95 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0, scale: 0.95 }}
                    transition={{ duration: 0.2, ease: 'easeOut' }}
                    className="flex-1 min-w-0 flex items-center"
                  >
                    <input
                      ref={todoFloatingInputRef}
                      type="text"
                      value={newTodoInput}
                      onChange={(e) => setNewTodoInput(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          e.preventDefault();
                          handleAddTodoItem();
                        }
                      }}
                      placeholder="Add task & enter..."
                      className={`w-full bg-transparent text-sm font-medium px-2 py-1 outline-none placeholder:text-neutral-500 ${
                        isDark ? 'text-white' : 'text-neutral-900'
                      }`}
                    />
                  </motion.div>
                ) : (
                  /* Subtle vertical divider for other types */
                  <div
                    className={`w-[1px] h-4 rounded-full ${
                      isDark ? 'bg-white/15' : 'bg-[#ede4d8]'
                    }`}
                  />
                )}

                {/* Mic button: Speech-to-Text Dictation */}
                <button
                  id="drawer-mic-btn"
                  type="button"
                  onClick={handleToggleSpeechToText}
                  className={`w-9 h-9 rounded-full flex items-center justify-center shrink-0 active:scale-90 transition-all ${
                    isListeningSpeech
                      ? 'bg-emerald-500 text-white animate-pulse shadow-md shadow-emerald-500/40 ring-2 ring-emerald-400/40'
                      : isDark
                      ? 'bg-[#1a1a1a] hover:bg-[#222222] text-[#38a3c2]'
                      : 'bg-[#faf6f0] hover:bg-[#ede4d8] text-[#1a5d74]'
                  }`}
                  aria-label="Speech to text"
                  title={
                    isListeningSpeech
                      ? 'Stop dictation'
                      : 'Speech to text (dictate)'
                  }
                >
                  {isListeningSpeech ? (
                    <MicOff className="w-4 h-4" />
                  ) : (
                    <Mic className="w-4 h-4" />
                  )}
                </button>
              </motion.div>
            </div>
            )}
          </motion.div>
        </div>
      )}

      {/* Lightbox Modal for fullscreen image preview */}
      <ImageLightbox
        isOpen={!!lightboxImg}
        src={lightboxImg}
        onClose={() => setLightboxImg(null)}
      />
    </AnimatePresence>
  );
}
