import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Pin,
  Plus,
  Trash2,
  Tag,
  Bold,
  Italic,
  Underline,
  Strikethrough,
  Highlighter,
  List,
  ListOrdered,
  CheckSquare,
  Quote,
  Minus,
  Undo2,
  Redo2,
  RemoveFormatting,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { ExpandableSearch, ProgressMorphButton } from '../components/motion';
import { saveNote, deleteNote } from '../services/dataService';

const HIGHLIGHT_SWATCHES = [
  { label: 'Yellow', color: '#FEF08A', dot: 'bg-[#FEF08A]' },
  { label: 'Mint', color: '#BBF7D0', dot: 'bg-[#BBF7D0]' },
  { label: 'Orange', color: '#FED7AA', dot: 'bg-[#FED7AA]' },
];

function stripHtml(html = '') {
  if (!html) return '';
  return html
    .replace(/<(br|\/p|\/div|\/li|\/h1|\/h2|\/blockquote)[^>]*>/gi, ' ')
    .replace(/<[^>]+>/g, '')
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/\s+/g, ' ')
    .trim();
}

function toEditorHtml(body = '') {
  if (!body) return '';
  if (/<[a-z][\s\S]*>/i.test(body)) {
    return body;
  }
  const escaped = body
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
  return escaped
    .split(/\n/)
    .map((line) => (line ? `<p>${line}</p>` : '<p><br></p>'))
    .join('');
}

function getPlainStats(html = '') {
  const plain = stripHtml(html);
  const words = plain ? plain.split(/\s+/).filter(Boolean).length : 0;
  return { words, chars: plain.length };
}

export default function Notes() {
  const { authUser, userData, appTheme } = useApp();
  const uid = authUser?.uid;
  const isDarkTheme = appTheme !== 'light';

  const notes = userData?.notes || [];
  const [searchQuery, setSearchQuery] = useState('');
  const [activeNoteId, setActiveNoteId] = useState(null);
  const [isNewDraft, setIsNewDraft] = useState(false);
  const [draft, setDraft] = useState({
    id: null,
    title: '',
    body: '',
    tagsText: '',
    pinned: false,
  });
  const [highlightOpen, setHighlightOpen] = useState(false);
  const [activeFormats, setActiveFormats] = useState({
    block: 'p',
    bold: false,
    italic: false,
    underline: false,
    strikeThrough: false,
    unorderedList: false,
    orderedList: false,
  });

  const hydratedUidRef = useRef(null);
  const titleInputRef = useRef(null);
  const editorContainerRef = useRef(null);
  const richEditorRef = useRef(null);

  const loadHtmlIntoEditor = useCallback((html) => {
    if (richEditorRef.current) {
      richEditorRef.current.innerHTML = toEditorHtml(html || '');
    }
  }, []);

  // Hydrate first note ONCE per signed-in user
  useEffect(() => {
    if (uid && hydratedUidRef.current !== uid && notes.length > 0 && !isNewDraft) {
      hydratedUidRef.current = uid;
      const first = notes[0];
      setActiveNoteId(first.id);
      setDraft({ ...first, tagsText: (first.tags || []).join(', ') });
      loadHtmlIntoEditor(first.body || '');
    }
  }, [uid, notes, isNewDraft, loadHtmlIntoEditor]);

  // Reset hydration tracker if user switches accounts
  useEffect(() => {
    if (hydratedUidRef.current && hydratedUidRef.current !== uid) {
      hydratedUidRef.current = null;
      setActiveNoteId(null);
      setIsNewDraft(false);
      setDraft({ id: null, title: '', body: '', tagsText: '', pinned: false });
      loadHtmlIntoEditor('');
    }
  }, [uid, loadHtmlIntoEditor]);

  const syncFormatStates = useCallback(() => {
    try {
      const blockRaw = (document.queryCommandValue('formatBlock') || 'p').toLowerCase().replace(/[<>]/g, '');
      setActiveFormats({
        block: blockRaw === 'h1' || blockRaw === 'h2' ? blockRaw : 'p',
        bold: document.queryCommandState('bold'),
        italic: document.queryCommandState('italic'),
        underline: document.queryCommandState('underline'),
        strikeThrough: document.queryCommandState('strikeThrough'),
        unorderedList: document.queryCommandState('insertUnorderedList'),
        orderedList: document.queryCommandState('insertOrderedList'),
      });
    } catch {
      // ignore selection query errors
    }
  }, []);

  const syncBodyFromEditor = useCallback(() => {
    if (!richEditorRef.current) return;
    const html = richEditorRef.current.innerHTML;
    setDraft((prev) => ({ ...prev, body: html }));
    syncFormatStates();
  }, [syncFormatStates]);

  const execCmd = (command, value = null) => {
    const el = richEditorRef.current;
    if (!el) return;
    el.focus();
    document.execCommand(command, false, value);
    syncBodyFromEditor();
  };

  const applyHighlight = (color) => {
    const el = richEditorRef.current;
    if (!el) return;
    el.focus();
    if (color === 'transparent') {
      document.execCommand('hiliteColor', false, 'transparent');
      document.execCommand('backColor', false, 'transparent');
    } else {
      const ok = document.execCommand('hiliteColor', false, color);
      if (!ok) document.execCommand('backColor', false, color);
    }
    setHighlightOpen(false);
    syncBodyFromEditor();
  };

  const insertChecklistItem = () => {
    const el = richEditorRef.current;
    if (!el) return;
    el.focus();
    const html =
      '<div class="orbit-todo-item"><input type="checkbox" class="orbit-todo-cb" /><span>To-do item</span></div><p><br></p>';
    document.execCommand('insertHTML', false, html);
    syncBodyFromEditor();
  };

  const handleEditorClick = (e) => {
    if (e.target && e.target.classList?.contains('orbit-todo-cb')) {
      const cb = e.target;
      if (cb.checked) cb.setAttribute('checked', 'checked');
      else cb.removeAttribute('checked');
      syncBodyFromEditor();
      return;
    }
    syncFormatStates();
  };

  const filteredNotes = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return [...notes]
      .sort((a, b) => Number(b.pinned) - Number(a.pinned) || (b.updatedAt || 0) - (a.updatedAt || 0))
      .filter((n) => {
        if (!q) return true;
        return (
          (n.title || '').toLowerCase().includes(q) ||
          stripHtml(n.body || '').toLowerCase().includes(q) ||
          (n.tags || []).some((t) => t.toLowerCase().includes(q))
        );
      });
  }, [notes, searchQuery]);

  const selectNote = (note) => {
    setIsNewDraft(false);
    setActiveNoteId(note.id);
    setDraft({
      ...note,
      tagsText: (note.tags || []).join(', '),
    });
    loadHtmlIntoEditor(note.body || '');
    if (window.innerWidth < 1024) {
      editorContainerRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  const handleNewNote = () => {
    setIsNewDraft(true);
    setActiveNoteId(null);
    setDraft({ id: null, title: '', body: '', tagsText: '', pinned: false });
    loadHtmlIntoEditor('');
    if (window.innerWidth < 1024) {
      editorContainerRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
    setTimeout(() => titleInputRef.current?.focus(), 60);
  };

  const handleSave = async () => {
    if (!uid) return false;
    const latestBody = richEditorRef.current ? richEditorRef.current.innerHTML : draft.body;
    const tags = draft.tagsText
      .split(',')
      .map((t) => t.trim())
      .filter(Boolean);
    const saved = await saveNote(uid, {
      id: draft.id,
      title: draft.title.trim() || 'Untitled Note',
      body: latestBody,
      tags,
      pinned: draft.pinned,
    });
    if (saved?.id) {
      setIsNewDraft(false);
      setActiveNoteId(saved.id);
      setDraft({ ...saved, tagsText: tags.join(', ') });
    }
    return true;
  };

  const handleDelete = async (id) => {
    if (!uid || !id) return;
    await deleteNote(uid, id);
    if (activeNoteId === id) {
      handleNewNote();
    }
  };

  const stats = useMemo(() => getPlainStats(draft.body), [draft.body]);

  const toolBtnClass = (isActive) =>
    `h-7 px-2 rounded-lg text-xs font-bold inline-flex items-center justify-center gap-1 transition-colors shrink-0 ${
      isActive
        ? 'bg-[#FF7A2F] text-white shadow-sm'
        : isDarkTheme
        ? 'text-slate-300 hover:bg-white/10 hover:text-white'
        : 'text-stone-600 hover:bg-stone-200/70 hover:text-stone-900'
    }`;

  return (
    <div className="space-y-6 text-stone-900">
      {/* Editorial Minimal Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-[#DEDED3] pb-5">
        <div>
          <div className="flex items-center gap-2 text-xs font-semibold text-stone-500 mb-1">
            <span className="w-2 h-2 rounded-full border-2 border-[#FF7A2F]" />
            <span>Editorial Notes</span>
          </div>
          <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-stone-900">
            Field Notes &amp; Writing
          </h1>
        </div>

        <div className="flex items-center gap-2.5">
          <ExpandableSearch
            value={searchQuery}
            onChange={setSearchQuery}
            placeholder="Search notes or #tags..."
            variant="minimal"
          />
          <button
            type="button"
            onClick={handleNewNote}
            className="h-10 px-5 rounded-full orbit-pill-active text-xs font-bold inline-flex items-center gap-1.5 transition-colors shrink-0"
          >
            <Plus className="w-4 h-4" />
            <span>New Note</span>
          </button>
        </div>
      </div>

      {/* Split Editorial Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Note Cards Column */}
        <div className="lg:col-span-5 space-y-3">
          {filteredNotes.length === 0 ? (
            <div className="p-8 border border-[#DEDED3] rounded-2xl text-center text-xs text-stone-500">
              No notes yet. Click &ldquo;New Note&rdquo; to start writing.
            </div>
          ) : (
            filteredNotes.map((note) => {
              const selected = note.id === activeNoteId && !isNewDraft;
              const previewText = stripHtml(note.body || '') || 'Empty note...';
              return (
                <div
                  key={note.id}
                  onClick={() => selectNote(note)}
                  className={`p-4 rounded-2xl border cursor-pointer transition-colors ${
                    selected
                      ? isDarkTheme
                        ? 'bg-white/10 border-[#FF7A2F]/60 shadow-sm'
                        : 'bg-white border-stone-900 shadow-sm'
                      : 'bg-transparent border-[#DEDED3] hover:bg-white/60'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <h2 className="text-sm font-bold text-stone-900 line-clamp-1">
                      {note.title}
                    </h2>
                    <div className="flex items-center gap-1 shrink-0">
                      {note.pinned && (
                        <span className="w-6 h-6 rounded-full bg-[#FF7A2F] text-white flex items-center justify-center">
                          <Pin className="w-3 h-3" />
                        </span>
                      )}
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleDelete(note.id);
                        }}
                        className="p-1 text-stone-400 hover:text-rose-600"
                        aria-label="Delete note"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                  <p className="text-xs text-stone-500 mt-1.5 line-clamp-2 leading-relaxed">
                    {previewText}
                  </p>
                  {(note.tags || []).length > 0 && (
                    <div className="flex flex-wrap gap-1.5 mt-3">
                      {note.tags.map((t) => (
                        <span
                          key={t}
                          className="px-2 py-0.5 rounded-full border border-[#DEDED3] text-[10px] font-semibold text-stone-600"
                        >
                          #{t}
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>

        {/* Rich Text Writing Studio */}
        <div
          ref={editorContainerRef}
          className="lg:col-span-7 border border-[#DEDED3] bg-white/80 rounded-3xl p-5 sm:p-6 flex flex-col justify-between min-h-[440px]"
        >
          <div className="space-y-3">
            {isNewDraft && (
              <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-orange-50 border border-orange-200 text-[#FF7A2F] text-[10px] font-extrabold uppercase tracking-wider">
                New Note Draft
              </span>
            )}
            <div className="flex items-center justify-between gap-3 border-b border-[#DEDED3] pb-3">
              <input
                ref={titleInputRef}
                type="text"
                placeholder="Headline..."
                value={draft.title}
                onChange={(e) => setDraft({ ...draft, title: e.target.value })}
                className="w-full text-xl sm:text-2xl font-extrabold tracking-tight bg-transparent focus:outline-none placeholder:text-stone-300"
              />
              <button
                type="button"
                onClick={() => setDraft({ ...draft, pinned: !draft.pinned })}
                className={`w-9 h-9 rounded-full border flex items-center justify-center shrink-0 transition-colors ${
                  draft.pinned
                    ? 'bg-[#FF7A2F] border-[#FF7A2F] text-white'
                    : 'border-[#DEDED3] text-stone-500 hover:border-stone-900'
                }`}
                title="Pin note"
              >
                <Pin className="w-4 h-4" />
              </button>
            </div>

            <div className="flex items-center gap-2 text-xs text-stone-500">
              <Tag className="w-3.5 h-3.5 shrink-0" />
              <input
                type="text"
                placeholder="Comma-separated tags (e.g. mindset, finance)"
                value={draft.tagsText}
                onChange={(e) => setDraft({ ...draft, tagsText: e.target.value })}
                className="w-full bg-transparent focus:outline-none"
              />
            </div>

            {/* Compact Rich Text Formatting Toolbar */}
            <div
              className={`relative flex flex-wrap items-center gap-1 p-1.5 rounded-2xl border ${
                isDarkTheme
                  ? 'bg-[#0F1420] border-white/10'
                  : 'bg-[#F2F2EA]/75 border-[#DEDED3]'
              }`}
            >
              {/* Text Style */}
              <button
                type="button"
                title="Heading 1"
                onMouseDown={(e) => {
                  e.preventDefault();
                  execCmd('formatBlock', 'H1');
                }}
                className={toolBtnClass(activeFormats.block === 'h1')}
              >
                H1
              </button>
              <button
                type="button"
                title="Heading 2"
                onMouseDown={(e) => {
                  e.preventDefault();
                  execCmd('formatBlock', 'H2');
                }}
                className={toolBtnClass(activeFormats.block === 'h2')}
              >
                H2
              </button>
              <button
                type="button"
                title="Body Paragraph"
                onMouseDown={(e) => {
                  e.preventDefault();
                  execCmd('formatBlock', 'P');
                }}
                className={toolBtnClass(activeFormats.block === 'p')}
              >
                P
              </button>

              <span className="w-px h-4 bg-stone-300/60 mx-0.5" />

              {/* Emphasis */}
              <button
                type="button"
                title="Bold"
                aria-label="Bold"
                onMouseDown={(e) => {
                  e.preventDefault();
                  execCmd('bold');
                }}
                className={toolBtnClass(activeFormats.bold)}
              >
                <Bold className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                title="Italic"
                aria-label="Italic"
                onMouseDown={(e) => {
                  e.preventDefault();
                  execCmd('italic');
                }}
                className={toolBtnClass(activeFormats.italic)}
              >
                <Italic className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                title="Underline"
                aria-label="Underline"
                onMouseDown={(e) => {
                  e.preventDefault();
                  execCmd('underline');
                }}
                className={toolBtnClass(activeFormats.underline)}
              >
                <Underline className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                title="Strikethrough"
                aria-label="Strikethrough"
                onMouseDown={(e) => {
                  e.preventDefault();
                  execCmd('strikeThrough');
                }}
                className={toolBtnClass(activeFormats.strikeThrough)}
              >
                <Strikethrough className="w-3.5 h-3.5" />
              </button>

              {/* Highlighter */}
              <div className="relative">
                <button
                  type="button"
                  title="Highlight text"
                  aria-label="Highlight text"
                  onMouseDown={(e) => {
                    e.preventDefault();
                    setHighlightOpen((v) => !v);
                  }}
                  className={toolBtnClass(highlightOpen)}
                >
                  <Highlighter className="w-3.5 h-3.5" />
                </button>
                {highlightOpen && (
                  <div
                    className={`absolute left-0 top-9 z-20 p-1.5 rounded-xl border shadow-lg flex items-center gap-1.5 ${
                      isDarkTheme
                        ? 'bg-[#121826] border-white/15'
                        : 'bg-white border-stone-200'
                    }`}
                  >
                    {HIGHLIGHT_SWATCHES.map((sw) => (
                      <button
                        key={sw.label}
                        type="button"
                        title={`Highlight ${sw.label}`}
                        onMouseDown={(e) => {
                          e.preventDefault();
                          applyHighlight(sw.color);
                        }}
                        className={`w-5 h-5 rounded-full border border-black/15 ${sw.dot} hover:scale-110 transition-transform`}
                      />
                    ))}
                    <button
                      type="button"
                      title="Clear highlight"
                      onMouseDown={(e) => {
                        e.preventDefault();
                        applyHighlight('transparent');
                      }}
                      className={`px-2 py-0.5 rounded-lg text-[10px] font-bold ${
                        isDarkTheme ? 'text-slate-300 hover:bg-white/10' : 'text-stone-600 hover:bg-stone-100'
                      }`}
                    >
                      Clear
                    </button>
                  </div>
                )}
              </div>

              <span className="w-px h-4 bg-stone-300/60 mx-0.5" />

              {/* Lists & Structure */}
              <button
                type="button"
                title="Bullet List"
                aria-label="Bullet List"
                onMouseDown={(e) => {
                  e.preventDefault();
                  execCmd('insertUnorderedList');
                }}
                className={toolBtnClass(activeFormats.unorderedList)}
              >
                <List className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                title="Numbered List"
                aria-label="Numbered List"
                onMouseDown={(e) => {
                  e.preventDefault();
                  execCmd('insertOrderedList');
                }}
                className={toolBtnClass(activeFormats.orderedList)}
              >
                <ListOrdered className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                title="Checklist Item"
                aria-label="Checklist Item"
                onMouseDown={(e) => {
                  e.preventDefault();
                  insertChecklistItem();
                }}
                className={toolBtnClass(false)}
              >
                <CheckSquare className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                title="Blockquote"
                aria-label="Blockquote"
                onMouseDown={(e) => {
                  e.preventDefault();
                  execCmd('formatBlock', 'BLOCKQUOTE');
                }}
                className={toolBtnClass(false)}
              >
                <Quote className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                title="Horizontal Divider"
                aria-label="Horizontal Divider"
                onMouseDown={(e) => {
                  e.preventDefault();
                  execCmd('insertHorizontalRule');
                }}
                className={toolBtnClass(false)}
              >
                <Minus className="w-3.5 h-3.5" />
              </button>

              <span className="w-px h-4 bg-stone-300/60 mx-0.5" />

              {/* Utilities */}
              <button
                type="button"
                title="Undo"
                aria-label="Undo"
                onMouseDown={(e) => {
                  e.preventDefault();
                  execCmd('undo');
                }}
                className={toolBtnClass(false)}
              >
                <Undo2 className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                title="Redo"
                aria-label="Redo"
                onMouseDown={(e) => {
                  e.preventDefault();
                  execCmd('redo');
                }}
                className={toolBtnClass(false)}
              >
                <Redo2 className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                title="Clear Formatting"
                aria-label="Clear Formatting"
                onMouseDown={(e) => {
                  e.preventDefault();
                  execCmd('removeFormat');
                  execCmd('formatBlock', 'P');
                }}
                className={toolBtnClass(false)}
              >
                <RemoveFormatting className="w-3.5 h-3.5" />
              </button>
            </div>

            {/* ContentEditable Rich Text Surface */}
            <div
              ref={richEditorRef}
              contentEditable
              suppressContentEditableWarning
              data-placeholder="Write without clutter... Format headings, lists, checklists & highlights above."
              onInput={syncBodyFromEditor}
              onKeyUp={syncFormatStates}
              onMouseUp={syncFormatStates}
              onClick={handleEditorClick}
              className="orbit-rich-editor min-h-[240px] max-h-[420px] overflow-y-auto px-1 py-2 text-sm leading-relaxed text-stone-800 focus:outline-none"
            />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 pt-4 border-t border-[#DEDED3]">
            <span className="text-[11px] text-stone-400 font-medium">
              {stats.words} {stats.words === 1 ? 'word' : 'words'} • {stats.chars} characters
            </span>
            <ProgressMorphButton
              onClick={handleSave}
              loadingText="Saving..."
              successText="Saved!"
              className="px-6 py-2.5 rounded-full orbit-pill-active text-xs font-bold"
            >
              {draft.id ? 'Save Note' : 'Create Note'}
            </ProgressMorphButton>
          </div>
        </div>
      </div>
    </div>
  );
}
