import { NoteItem, TodoSubItem } from '../types';

export function cleanNoteTextForPreview(raw?: string): string {
  if (!raw) return '';
  let text = raw;
  if (/<[a-z][\s\S]*>/i.test(text)) {
    text = text
      .replace(/<br\s*\/?>/gi, '\n')
      .replace(/<\/p>/gi, '\n')
      .replace(/<\/blockquote>/gi, '\n')
      .replace(/<\/li>/gi, '\n')
      .replace(/<[^>]*>/g, '')
      .replace(/&nbsp;/g, ' ')
      .replace(/&quot;/g, '"')
      .replace(/&#39;/g, "'")
      .replace(/&amp;/g, '&')
      .replace(/&lt;/g, '<')
      .replace(/&gt;/g, '>')
      .replace(/\n{3,}/g, '\n\n')
      .trim();
  }
  return text;
}

let uniqueIdCounter = 0;

export function createUniqueId(prefix = 'id'): string {
  uniqueIdCounter = (uniqueIdCounter + 1) % 1_000_000;
  const rand =
    typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
      ? crypto.randomUUID().slice(0, 8)
      : Math.random().toString(36).substring(2, 8);
  return `${prefix}-${Date.now()}-${uniqueIdCounter}-${rand}`;
}

export function ensureUniqueTodoItems(items: TodoSubItem[], noteId?: string): TodoSubItem[] {
  const seenIds = new Set<string>();
  return items.map((item, idx) => {
    let itemId = item?.id ? String(item.id).trim() : '';
    if (!itemId || seenIds.has(itemId)) {
      itemId = `todo-${noteId || 'note'}-${idx}-${seenIds.size}-${uniqueIdCounter++}`;
    }
    seenIds.add(itemId);
    return { ...item, id: itemId };
  });
}

function dedupeById<T extends { id?: string }>(arr: T[] | undefined, prefix: string): T[] | undefined {
  if (!arr || arr.length === 0) return arr;
  const seen = new Set<string>();
  return arr.map((item, idx) => {
    let id = item?.id ? String(item.id).trim() : '';
    if (!id || seen.has(id)) {
      id = `${prefix}-${idx}-${seen.size}-${uniqueIdCounter++}`;
    }
    seen.add(id);
    return { ...item, id };
  });
}

export function ensureUniqueNoteAttachments(note: NoteItem): NoteItem {
  let changed = false;
  let nextTodoItems = note.todoItems;
  let nextVoiceNotes = note.voiceNotes;
  let nextDocs = note.documents;
  let nextPersonalInfo = note.personalInfo;
  let nextTags = note.tags;

  if (note.todoItems && note.todoItems.length > 0) {
    const deduped = ensureUniqueTodoItems(note.todoItems, note.id);
    if (deduped.some((d, i) => d.id !== note.todoItems?.[i]?.id)) {
      nextTodoItems = deduped;
      changed = true;
    }
  }
  if (note.voiceNotes && note.voiceNotes.length > 0) {
    const deduped = dedupeById(note.voiceNotes, 'vn');
    if (deduped && deduped.some((d, i) => d.id !== note.voiceNotes?.[i]?.id)) {
      nextVoiceNotes = deduped;
      changed = true;
    }
  }
  if (note.documents && note.documents.length > 0) {
    const deduped = dedupeById(note.documents, 'doc');
    if (deduped && deduped.some((d, i) => d.id !== note.documents?.[i]?.id)) {
      nextDocs = deduped;
      changed = true;
    }
  }
  if (note.personalInfo && note.personalInfo.length > 0) {
    const deduped = dedupeById(note.personalInfo, 'pi');
    if (deduped && deduped.some((d, i) => d.id !== note.personalInfo?.[i]?.id)) {
      nextPersonalInfo = deduped;
      changed = true;
    }
  }
  if (note.tags && note.tags.length > 1) {
    const dedupedTags = Array.from(new Set(note.tags.map((t) => String(t).trim()).filter(Boolean)));
    if (dedupedTags.length !== note.tags.length) {
      nextTags = dedupedTags;
      changed = true;
    }
  }

  if (!changed) return note;
  return {
    ...note,
    todoItems: nextTodoItems,
    voiceNotes: nextVoiceNotes,
    documents: nextDocs,
    personalInfo: nextPersonalInfo,
    tags: nextTags,
  };
}

export function ensureUniqueNotesList(notes: NoteItem[]): NoteItem[] {
  const seenIds = new Set<string>();
  const seenActiveTodayIds = new Set<string>();
  const result: NoteItem[] = [];

  for (const raw of notes) {
    if (!raw || typeof raw !== 'object') continue;
    let id = raw.id ? String(raw.id).trim() : '';
    if (!id || seenIds.has(id)) {
      id = createUniqueId('note');
    }

    const isToday =
      raw.isTodayList ||
      (raw.title || '').trim().toLowerCase() === 'today' ||
      id.startsWith('todo-today-');
    if (isToday && !raw.isArchived) {
      const todayKey = raw.todayDate || 'active';
      if (seenActiveTodayIds.has(todayKey)) {
        continue;
      }
      seenActiveTodayIds.add(todayKey);
    }

    seenIds.add(id);
    const normalized = raw.id === id ? raw : { ...raw, id };
    result.push(ensureUniqueNoteAttachments(normalized));
  }

  return result;
}

export function parseTodoItemsFromNote(note: NoteItem): TodoSubItem[] {
  const rawItems: TodoSubItem[] = [];

  if (note.todoItems && note.todoItems.length > 0) {
    rawItems.push(...note.todoItems);
  } else if (note.content) {
    const text = note.content;
    const bracketMatches = [...text.matchAll(/\[(x|X|\s*)\]\s*([^\[\n\r]+)/g)];

    if (bracketMatches.length > 0) {
      bracketMatches.forEach((m, idx) => {
        const isCompleted = m[1].toLowerCase() === 'x';
        let taskText = m[2].trim();
        let dueDate: string | undefined = undefined;
        const dateMatch = taskText.match(/@(\d{4}-\d{2}-\d{2})/);
        if (dateMatch) {
          dueDate = dateMatch[1];
          taskText = taskText.replace(/@\d{4}-\d{2}-\d{2}/, '').trim();
        }
        if (taskText) {
          rawItems.push({
            id: `todo-${note.id || 'note'}-${idx}`,
            text: taskText,
            completed: isCompleted,
            dueDate,
          });
        }
      });
    } else if (note.entryType === 'todo' || note.isTodo) {
      const lines = text.split('\n').map((l) => l.trim()).filter(Boolean);
      lines.forEach((line, idx) => {
        const cleanLine = line.replace(/^[-*•]\s*/, '').trim();
        if (cleanLine) {
          rawItems.push({
            id: `todo-${note.id || 'note'}-${idx}`,
            text: cleanLine,
            completed: false,
          });
        }
      });
    }
  }

  return ensureUniqueTodoItems(rawItems, note.id);
}

export function sanitizeLoadedNotes(parsed: unknown): NoteItem[] {
  if (!Array.isArray(parsed)) return [];

  const cleaned = parsed.filter((item): item is NoteItem => {
    if (!item || typeof item !== 'object') return false;
    if (
      item.id === 'safe-personal-identity' ||
      item.id === 'safe-discord' ||
      item.id === 'safe-netflix' ||
      item.id === 'safe-prime-video'
    ) {
      return false;
    }
    const isToday =
      item.isTodayList ||
      (item.title || '').trim().toLowerCase() === 'today' ||
      (typeof item.id === 'string' && item.id.startsWith('todo-today-'));
    const tasks = parseTodoItemsFromNote(item);
    if (isToday && tasks.length === 0 && (!item.content || !item.content.trim())) {
      return false;
    }
    return true;
  });

  return ensureUniqueNotesList(cleaned);
}
