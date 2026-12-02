import React, { useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  BookOpen,
  Columns2,
  Eye,
  FileText,
  FileUp,
  Heading1,
  Heading2,
  Layers,
  Link2,
  List,
  Mic,
  MicOff,
  Network,
  Pencil,
  Plus,
  Send,
  Sparkles,
  Trash2,
  Upload,
} from 'lucide-react';
import {
  askStudyAssistant,
  blobToBase64,
  extractUploadedDocument,
  generateStudySetFromNote,
  readFileAsBase64,
  transcribeLectureAudio,
} from '../api';
import { parseWikiLinks } from '../store';
import type { NoteItem, StudySet, TranscriptRecord } from '../types';
import { MindMapGraph } from './MindMapGraph';

interface StudyAiSuiteViewProps {
  notes: NoteItem[];
  activeNoteId: string;
  studySets: Record<string, StudySet>;
  transcripts: TranscriptRecord[];
  onSelectNote: (noteId: string) => void;
  onCreateNote: (title?: string, subject?: string, content?: string, sourceFileName?: string) => string;
  onUpdateNote: (noteId: string, patch: Partial<NoteItem>) => void;
  onDeleteNote: (noteId: string) => void;
  onSaveStudySet: (noteId: string, set: StudySet) => void;
  onRateFlashcard: (noteId: string, cardId: string, difficulty: 'hard' | 'good' | 'easy') => void;
  onSaveTranscript: (record: TranscriptRecord) => void;
}

type StudySubTab = 'reader' | 'studyset' | 'transcriber' | 'graph';
type NoteViewMode = 'styled' | 'split' | 'edit';

function renderInlineMarkdown(
  text: string,
  onJumpWiki: (target: string) => void
): React.ReactNode[] {
  const tokenRegex =
    /(\[\[[^[\]]+\]\]|\*\*[^*]+\*\*|\*[^*]+\*|`[^`]+`|\$[^$]+\$)/g;
  const parts: React.ReactNode[] = [];
  let lastIndex = 0;
  let match: RegExpExecArray | null = tokenRegex.exec(text);
  let keyIdx = 0;

  while (match) {
    if (match.index > lastIndex) {
      parts.push(text.slice(lastIndex, match.index));
    }
    const token = match[0];
    if (token.startsWith('[[') && token.endsWith(']]')) {
      const target = token.slice(2, -2).trim();
      parts.push(
        <button
          key={`wl-${keyIdx}`}
          type="button"
          className="ws-inline-wikilink"
          onClick={() => onJumpWiki(target)}
        >
          {target}
        </button>
      );
    } else if (token.startsWith('**') && token.endsWith('**')) {
      parts.push(
        <strong key={`b-${keyIdx}`} className="ws-note-strong">
          {token.slice(2, -2)}
        </strong>
      );
    } else if (token.startsWith('*') && token.endsWith('*')) {
      parts.push(
        <em key={`i-${keyIdx}`} className="ws-note-em">
          {token.slice(1, -1)}
        </em>
      );
    } else if (token.startsWith('`') && token.endsWith('`')) {
      parts.push(
        <code key={`c-${keyIdx}`} className="ws-note-code">
          {token.slice(1, -1)}
        </code>
      );
    } else if (token.startsWith('$') && token.endsWith('$')) {
      parts.push(
        <code key={`m-${keyIdx}`} className="ws-note-math-inline">
          {token.slice(1, -1)}
        </code>
      );
    }
    keyIdx += 1;
    lastIndex = tokenRegex.lastIndex;
    match = tokenRegex.exec(text);
  }

  if (lastIndex < text.length) {
    parts.push(text.slice(lastIndex));
  }
  return parts;
}

interface StylizedNoteProps {
  content: string;
  onJumpWiki: (target: string) => void;
}

const StylizedNoteContent: React.FC<StylizedNoteProps> = ({
  content,
  onJumpWiki,
}) => {
  const blocks = useMemo(() => {
    const lines = content.split(/\r?\n/);
    const rendered: React.ReactNode[] = [];
    let i = 0;

    while (i < lines.length) {
      const rawLine = lines[i];
      const trimmed = rawLine.trim();

      if (!trimmed) {
        i += 1;
        continue;
      }

      if (trimmed === '---' || trimmed === '***') {
        rendered.push(<hr key={`hr-${i}`} className="ws-note-divider" />);
        i += 1;
        continue;
      }

      if (trimmed.startsWith('$$') && trimmed.endsWith('$$') && trimmed.length > 4) {
        rendered.push(
          <div key={`math-${i}`} className="ws-note-math-block">
            <code>{trimmed.slice(2, -2).trim()}</code>
          </div>
        );
        i += 1;
        continue;
      }

      if (trimmed.startsWith('### ')) {
        rendered.push(
          <h3 key={`h3-${i}`} className="ws-note-h3">
            {renderInlineMarkdown(trimmed.slice(4), onJumpWiki)}
          </h3>
        );
        i += 1;
        continue;
      }

      if (trimmed.startsWith('## ')) {
        rendered.push(
          <h2 key={`h2-${i}`} className="ws-note-h2">
            <span className="ws-note-h2-dot" aria-hidden="true" />
            <span>{renderInlineMarkdown(trimmed.slice(3), onJumpWiki)}</span>
          </h2>
        );
        i += 1;
        continue;
      }

      if (trimmed.startsWith('# ')) {
        rendered.push(
          <h1 key={`h1-${i}`} className="ws-note-h1">
            {renderInlineMarkdown(trimmed.slice(2), onJumpWiki)}
          </h1>
        );
        i += 1;
        continue;
      }

      if (trimmed.startsWith('> ')) {
        rendered.push(
          <blockquote key={`bq-${i}`} className="ws-note-quote">
            {renderInlineMarkdown(trimmed.slice(2), onJumpWiki)}
          </blockquote>
        );
        i += 1;
        continue;
      }

      if (/^[-*]\s+/.test(trimmed)) {
        const items: React.ReactNode[] = [];
        const startIdx = i;
        while (i < lines.length && /^[-*]\s+/.test(lines[i].trim())) {
          const itemText = lines[i].trim().replace(/^[-*]\s+/, '');
          items.push(
            <li key={`ul-item-${i}`} className="ws-note-li">
              {renderInlineMarkdown(itemText, onJumpWiki)}
            </li>
          );
          i += 1;
        }
        rendered.push(
          <ul key={`ul-${startIdx}`} className="ws-note-ul">
            {items}
          </ul>
        );
        continue;
      }

      if (/^\d+\.\s+/.test(trimmed)) {
        const items: React.ReactNode[] = [];
        const startIdx = i;
        while (i < lines.length && /^\d+\.\s+/.test(lines[i].trim())) {
          const itemText = lines[i].trim().replace(/^\d+\.\s+/, '');
          items.push(
            <li key={`ol-item-${i}`} className="ws-note-li">
              {renderInlineMarkdown(itemText, onJumpWiki)}
            </li>
          );
          i += 1;
        }
        rendered.push(
          <ol key={`ol-${startIdx}`} className="ws-note-ol">
            {items}
          </ol>
        );
        continue;
      }

      rendered.push(
        <p key={`p-${i}`} className="ws-note-p">
          {renderInlineMarkdown(trimmed, onJumpWiki)}
        </p>
      );
      i += 1;
    }

    return rendered;
  }, [content, onJumpWiki]);

  if (blocks.length === 0) {
    return (
      <div className="ws-note-styled-empty">
        <FileText size={22} />
        <p>This note is empty. Switch to Edit or Split view to start writing.</p>
      </div>
    );
  }

  return <div className="ws-note-styled-body">{blocks}</div>;
};

export const StudyAiSuiteView: React.FC<StudyAiSuiteViewProps> = ({
  notes,
  activeNoteId,
  studySets,
  transcripts,
  onSelectNote,
  onCreateNote,
  onUpdateNote,
  onDeleteNote,
  onSaveStudySet,
  onRateFlashcard,
  onSaveTranscript,
}) => {
  const [subTab, setSubTab] = useState<StudySubTab>('reader');
  const [noteViewMode, setNoteViewMode] = useState<NoteViewMode>('styled');

  // Reader + AI Assistant state
  const [chatInput, setChatInput] = useState('');
  const [aiMessages, setAiMessages] = useState<
    Array<{ id: string; role: 'user' | 'assistant'; text: string }>
  >([]);
  const [aiLoading, setAiLoading] = useState(false);
  const [aiError, setAiError] = useState('');
  const [uploadLoading, setUploadLoading] = useState(false);

  // Study Set (Flashcards + Quiz) state
  const [setLoading, setSetLoading] = useState(false);
  const [setError, setSetError] = useState('');
  const [cardIndex, setCardIndex] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const [quizAnswers, setQuizAnswers] = useState<Record<string, number>>({});
  const [quizSubmitted, setQuizSubmitted] = useState(false);

  // Audio Transcriber state
  const [isRecording, setIsRecording] = useState(false);
  const [recordSeconds, setRecordSeconds] = useState(0);
  const [transcribeLoading, setTranscribeLoading] = useState(false);
  const [transcribeError, setTranscribeError] = useState('');
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);
  const recordTimerRef = useRef<number | null>(null);

  const activeNote =
    notes.find((n) => n.id === activeNoteId) || notes[0] || null;
  const activeStudySet = activeNote ? studySets[activeNote.id] || null : null;

  const wikiLinks = useMemo(
    () => (activeNote ? parseWikiLinks(activeNote.content) : []),
    [activeNote]
  );

  const noteMetrics = useMemo(() => {
    if (!activeNote) return { words: 0, readMins: 1 };
    const words = activeNote.content
      .trim()
      .split(/\s+/)
      .filter(Boolean).length;
    return { words, readMins: Math.max(1, Math.ceil(words / 180)) };
  }, [activeNote]);

  function insertMarkdownSnippet(snippet: string) {
    if (!activeNote) return;
    const prefix = activeNote.content.endsWith('\n') || !activeNote.content ? '' : '\n';
    onUpdateNote(activeNote.id, {
      content: `${activeNote.content}${prefix}${snippet}`,
    });
  }

  async function handleDocumentUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    setAiError('');
    setUploadLoading(true);
    try {
      const lower = file.name.toLowerCase();
      let extractedText = '';
      if (lower.endsWith('.txt') || lower.endsWith('.md')) {
        extractedText = await file.text();
      } else if (lower.endsWith('.pdf') || lower.endsWith('.docx')) {
        const base64Data = await readFileAsBase64(file);
        const resp = await extractUploadedDocument({
          fileName: file.name,
          mimeType: file.type,
          base64Data,
        });
        extractedText = resp.text;
      } else {
        throw new Error('Please upload a PDF, DOCX, TXT, or Markdown file.');
      }

      const cleanTitle = file.name.replace(/\.[^.]+$/, '');
      onCreateNote(cleanTitle, 'Uploaded File', extractedText, file.name);
    } catch (err) {
      setAiError((err as Error).message || 'Could not process uploaded file.');
    } finally {
      setUploadLoading(false);
    }
  }

  async function runAssistant(mode: 'summary' | 'terms' | 'explain' | 'chat', question?: string) {
    if (!activeNote) return;
    setAiError('');
    setAiLoading(true);

    const userLabel =
      mode === 'summary'
        ? 'Generate bullet summary'
        : mode === 'terms'
        ? 'Extract key terms & definitions'
        : mode === 'explain'
        ? 'Explain complex concepts simply'
        : question || '';

    setAiMessages((prev) => [
      ...prev,
      { id: `u-${Date.now()}`, role: 'user', text: userLabel },
    ]);

    try {
      const resp = await askStudyAssistant({
        mode,
        noteTitle: activeNote.title,
        noteContent: activeNote.content,
        question,
      });
      setAiMessages((prev) => [
        ...prev,
        { id: `a-${Date.now()}`, role: 'assistant', text: resp.reply },
      ]);
    } catch (err) {
      setAiError((err as Error).message || 'AI Assistant request failed.');
    } finally {
      setAiLoading(false);
    }
  }

  async function handleChatSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!chatInput.trim() || aiLoading) return;
    const q = chatInput.trim();
    setChatInput('');
    await runAssistant('chat', q);
  }

  async function handleGenerateStudySet() {
    if (!activeNote) return;
    setSetError('');
    setSetLoading(true);
    setSubTab('studyset');
    try {
      const data = await generateStudySetFromNote({
        noteTitle: activeNote.title,
        noteContent: activeNote.content,
      });
      const built: StudySet = {
        noteId: activeNote.id,
        noteTitle: activeNote.title,
        generatedAt: new Date().toISOString(),
        flashcards: (data.flashcards || []).map((fc, idx) => ({
          id: `fc-${Date.now()}-${idx}`,
          noteId: activeNote.id,
          topic: fc.topic || activeNote.subject,
          front: fc.front,
          back: fc.back,
          difficulty: 'new',
          reviewCount: 0,
        })),
        quiz: (data.quiz || []).map((q, idx) => ({
          id: `qz-${Date.now()}-${idx}`,
          question: q.question,
          options: q.options || [],
          correctIndex: typeof q.correctIndex === 'number' ? q.correctIndex : 0,
          explanation: q.explanation || '',
        })),
      };
      onSaveStudySet(activeNote.id, built);
      setCardIndex(0);
      setFlipped(false);
      setQuizAnswers({});
      setQuizSubmitted(false);
    } catch (err) {
      setSetError((err as Error).message || 'Failed to generate study set.');
    } finally {
      setSetLoading(false);
    }
  }

  async function sendAudioBlobToGemini(blob: Blob, titleLabel: string) {
    setTranscribeError('');
    setTranscribeLoading(true);
    try {
      const base64Audio = await blobToBase64(blob);
      const data = await transcribeLectureAudio({
        mimeType: blob.type || 'audio/webm',
        base64Audio,
      });
      const record: TranscriptRecord = {
        id: `tr-${Date.now()}`,
        title: titleLabel,
        createdAt: new Date().toLocaleString(),
        summary: data.summary || '',
        segments:
          data.segments && data.segments.length > 0
            ? data.segments
            : [{ timestamp: '00:00', text: data.transcript }],
        examHints: data.examHints || [],
      };
      onSaveTranscript(record);
    } catch (err) {
      setTranscribeError((err as Error).message || 'Audio transcription failed.');
    } finally {
      setTranscribeLoading(false);
    }
  }

  async function toggleMicRecording() {
    if (isRecording) {
      mediaRecorderRef.current?.stop();
      setIsRecording(false);
      if (recordTimerRef.current) {
        window.clearInterval(recordTimerRef.current);
        recordTimerRef.current = null;
      }
      return;
    }

    setTranscribeError('');
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const recorder = new MediaRecorder(stream);
      audioChunksRef.current = [];
      recorder.ondataavailable = (ev) => {
        if (ev.data.size > 0) audioChunksRef.current.push(ev.data);
      };
      recorder.onstop = () => {
        stream.getTracks().forEach((t) => t.stop());
        const audioBlob = new Blob(audioChunksRef.current, {
          type: recorder.mimeType || 'audio/webm',
        });
        if (audioBlob.size > 0) {
          sendAudioBlobToGemini(
            audioBlob,
            `Lecture Recording (${new Date().toLocaleTimeString()})`
          );
        }
      };
      recorder.start();
      mediaRecorderRef.current = recorder;
      setRecordSeconds(0);
      setIsRecording(true);
      recordTimerRef.current = window.setInterval(() => {
        setRecordSeconds((s) => s + 1);
      }, 1000);
    } catch {
      setTranscribeError(
        'Microphone permission denied or unavailable. You can upload an audio file instead.'
      );
    }
  }

  async function handleAudioFileUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    await sendAudioBlobToGemini(file, file.name);
  }

  function handleWikiLinkJump(targetTitle: string) {
    const found = notes.find(
      (n) => n.title.toLowerCase() === targetTitle.toLowerCase()
    );
    if (found) {
      onSelectNote(found.id);
    } else {
      onCreateNote(
        targetTitle,
        activeNote?.subject || 'General',
        `# ${targetTitle}\n\nLinked from [[${activeNote?.title || 'Notes'}]].\n`
      );
    }
  }

  const currentCard =
    activeStudySet && activeStudySet.flashcards.length > 0
      ? activeStudySet.flashcards[cardIndex % activeStudySet.flashcards.length]
      : null;

  const quizScore = useMemo(() => {
    if (!activeStudySet || !quizSubmitted) return null;
    let correct = 0;
    activeStudySet.quiz.forEach((q) => {
      if (quizAnswers[q.id] === q.correctIndex) correct += 1;
    });
    return { correct, total: activeStudySet.quiz.length };
  }, [activeStudySet, quizAnswers, quizSubmitted]);

  return (
    <div className="ws-stack">
      <div className="ws-page-header">
        <div>
          <p className="ws-kicker">Study &amp; AI Suite</p>
          <h1 className="ws-page-title">Knowledge Workspace</h1>
        </div>

        <div className="ws-segmented" role="tablist" aria-label="Study Suite modules">
          <button
            type="button"
            role="tab"
            aria-selected={subTab === 'reader'}
            className={`ws-seg-btn ${subTab === 'reader' ? 'is-active' : ''}`}
            onClick={() => setSubTab('reader')}
          >
            <BookOpen size={14} />
            <span>Reader &amp; AI</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={subTab === 'studyset'}
            className={`ws-seg-btn ${subTab === 'studyset' ? 'is-active' : ''}`}
            onClick={() => setSubTab('studyset')}
          >
            <Layers size={14} />
            <span>Flashcards &amp; Quiz</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={subTab === 'transcriber'}
            className={`ws-seg-btn ${subTab === 'transcriber' ? 'is-active' : ''}`}
            onClick={() => setSubTab('transcriber')}
          >
            <Mic size={14} />
            <span>Transcriber</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={subTab === 'graph'}
            className={`ws-seg-btn ${subTab === 'graph' ? 'is-active' : ''}`}
            onClick={() => setSubTab('graph')}
          >
            <Network size={14} />
            <span>Mind Map</span>
          </button>
        </div>
      </div>

      {/* SUB-TAB 1: SPLIT-SCREEN READER & AI ASSISTANT */}
      {subTab === 'reader' && (
        <div className="ws-study-split">
          {/* Left Pane: Notes Library + Stylized Reader & Editor */}
          <section className="ws-card ws-editor-pane">
            <div className="ws-section-heading-row">
              <div>
                <p className="ws-section-eyebrow">Study Notes Library</p>
                <h2 className="ws-section-heading">
                  Course Notes &amp; Document Reader
                </h2>
              </div>
              <div className="ws-editor-actions">
                <button
                  type="button"
                  className="ws-btn ws-btn-ghost ws-btn-sm"
                  onClick={() => {
                    onCreateNote(
                      'Untitled Study Note',
                      'General',
                      '# New Study Note\n\n## Key Concepts\n- Add main ideas here\n- Use [[Note Title]] to link concepts.'
                    );
                    setNoteViewMode('split');
                  }}
                >
                  <Plus size={14} />
                  <span>New Note</span>
                </button>
                <label className="ws-btn ws-btn-secondary ws-btn-sm ws-file-btn">
                  <FileUp size={14} />
                  <span>{uploadLoading ? 'Extracting...' : 'Upload PDF/DOCX/TXT'}</span>
                  <input
                    type="file"
                    accept=".txt,.md,.pdf,.docx"
                    hidden
                    disabled={uploadLoading}
                    onChange={handleDocumentUpload}
                  />
                </label>
              </div>
            </div>

            <div className="ws-note-library-strip" role="list" aria-label="Saved study notes">
              {notes.map((n) => (
                <button
                  key={n.id}
                  type="button"
                  role="listitem"
                  className={`ws-note-card-tab ${n.id === activeNote?.id ? 'is-active' : ''}`}
                  onClick={() => onSelectNote(n.id)}
                >
                  <span className="ws-note-card-subject">{n.subject}</span>
                  <span className="ws-note-card-title">{n.title}</span>
                </button>
              ))}
            </div>

            {uploadLoading && (
              <div className="ws-skeleton-stack" aria-busy="true">
                <div className="ws-skeleton-line" style={{ width: '65%' }} />
                <div className="ws-skeleton-line" style={{ width: '92%' }} />
                <div className="ws-skeleton-line" style={{ width: '80%' }} />
              </div>
            )}

            {activeNote && (
              <>
                <div className="ws-note-header-card">
                  <div className="ws-note-meta-top">
                    <span className="ws-code-badge">{activeNote.subject || 'General'}</span>
                    <span className="ws-muted-xs tabular-nums">
                      {noteMetrics.words} words · ~{noteMetrics.readMins} min read · {wikiLinks.length} links
                    </span>
                  </div>

                  <div className="ws-note-meta-row">
                    <input
                      type="text"
                      className="ws-note-title-input"
                      value={activeNote.title}
                      aria-label="Note title"
                      onChange={(e) =>
                        onUpdateNote(activeNote.id, { title: e.target.value })
                      }
                    />
                    <input
                      type="text"
                      className="ws-input ws-input-sm"
                      value={activeNote.subject}
                      aria-label="Subject code"
                      placeholder="Subject"
                      onChange={(e) =>
                        onUpdateNote(activeNote.id, { subject: e.target.value })
                      }
                    />
                  </div>

                  <div className="ws-note-controls-bar">
                    <div className="ws-segmented" role="tablist" aria-label="Note view mode">
                      <button
                        type="button"
                        role="tab"
                        aria-selected={noteViewMode === 'styled'}
                        className={`ws-seg-btn ${noteViewMode === 'styled' ? 'is-active' : ''}`}
                        onClick={() => setNoteViewMode('styled')}
                      >
                        <Eye size={13} />
                        <span>Styled</span>
                      </button>
                      <button
                        type="button"
                        role="tab"
                        aria-selected={noteViewMode === 'split'}
                        className={`ws-seg-btn ${noteViewMode === 'split' ? 'is-active' : ''}`}
                        onClick={() => setNoteViewMode('split')}
                      >
                        <Columns2 size={13} />
                        <span>Split</span>
                      </button>
                      <button
                        type="button"
                        role="tab"
                        aria-selected={noteViewMode === 'edit'}
                        className={`ws-seg-btn ${noteViewMode === 'edit' ? 'is-active' : ''}`}
                        onClick={() => setNoteViewMode('edit')}
                      >
                        <Pencil size={13} />
                        <span>Edit</span>
                      </button>
                    </div>

                    <div className="ws-editor-actions">
                      <button
                        type="button"
                        className="ws-btn ws-btn-primary ws-btn-sm"
                        onClick={handleGenerateStudySet}
                        disabled={setLoading}
                      >
                        <Sparkles size={14} />
                        <span>Generate Study Set</span>
                      </button>
                      {notes.length > 1 && (
                        <button
                          type="button"
                          className="ws-icon-btn-sm"
                          aria-label="Delete note"
                          onClick={() => onDeleteNote(activeNote.id)}
                        >
                          <Trash2 size={15} />
                        </button>
                      )}
                    </div>
                  </div>
                </div>

                {noteViewMode !== 'styled' && (
                  <div className="ws-format-bar" aria-label="Quick formatting tools">
                    <button
                      type="button"
                      className="ws-format-btn"
                      onClick={() => insertMarkdownSnippet('# Heading\n')}
                      title="Insert Heading 1"
                    >
                      <Heading1 size={14} />
                      <span>H1</span>
                    </button>
                    <button
                      type="button"
                      className="ws-format-btn"
                      onClick={() => insertMarkdownSnippet('## Section Heading\n')}
                      title="Insert Heading 2"
                    >
                      <Heading2 size={14} />
                      <span>H2</span>
                    </button>
                    <button
                      type="button"
                      className="ws-format-btn"
                      onClick={() => insertMarkdownSnippet('- **Key Point**: ')}
                      title="Insert bullet point"
                    >
                      <List size={14} />
                      <span>Bullet</span>
                    </button>
                    <button
                      type="button"
                      className="ws-format-btn"
                      onClick={() => insertMarkdownSnippet('[[Related Note]]')}
                      title="Insert Wiki-Link"
                    >
                      <Link2 size={14} />
                      <span>Wiki-Link</span>
                    </button>
                  </div>
                )}

                <div className={`ws-note-workspace is-mode-${noteViewMode}`}>
                  {noteViewMode !== 'styled' && (
                    <div className="ws-note-pane-block">
                      <p className="ws-pane-subheading">Markdown Source</p>
                      <textarea
                        className="ws-markdown-editor"
                        value={activeNote.content}
                        onChange={(e) =>
                          onUpdateNote(activeNote.id, { content: e.target.value })
                        }
                        placeholder="Write Markdown notes here. Use # Headings, - bullets, and [[Note Title]] to connect ideas..."
                      />
                    </div>
                  )}

                  {noteViewMode !== 'edit' && (
                    <div className="ws-note-pane-block ws-note-styled-surface">
                      <p className="ws-pane-subheading">Formatted Study Sheet</p>
                      <StylizedNoteContent
                        content={activeNote.content}
                        onJumpWiki={handleWikiLinkJump}
                      />
                    </div>
                  )}
                </div>

                <div className="ws-wikilinks-bar">
                  <span className="ws-label-sm">
                    <Link2 size={13} /> Linked Concepts:
                  </span>
                  {wikiLinks.length === 0 ? (
                    <span className="ws-muted-xs">
                      Add [[Note Title]] anywhere in your text to connect ideas on the Mind Map.
                    </span>
                  ) : (
                    wikiLinks.map((link) => (
                      <button
                        key={link}
                        type="button"
                        className="ws-chip"
                        onClick={() => handleWikiLinkJump(link)}
                      >
                        [[{link}]]
                      </button>
                    ))
                  )}
                </div>
              </>
            )}
          </section>

          {/* Right Pane: Gemini AI Study Assistant */}
          <section className="ws-card ws-ai-pane" aria-label="AI Study Assistant">
            <div className="ws-section-heading-row">
              <div>
                <p className="ws-section-eyebrow">AI Tutor &amp; Summarizer</p>
                <div className="ws-card-title-row">
                  <Sparkles size={16} />
                  <h2 className="ws-section-heading">Gemini Study Assistant</h2>
                </div>
              </div>
            </div>

            <div className="ws-quick-ai-row">
              <button
                type="button"
                className="ws-chip"
                disabled={aiLoading}
                onClick={() => runAssistant('summary')}
              >
                Bullet Summary
              </button>
              <button
                type="button"
                className="ws-chip"
                disabled={aiLoading}
                onClick={() => runAssistant('terms')}
              >
                Key Terms
              </button>
              <button
                type="button"
                className="ws-chip"
                disabled={aiLoading}
                onClick={() => runAssistant('explain')}
              >
                Explain Clearly
              </button>
            </div>

            {aiError && (
              <div className="ws-alert-error" role="alert">
                <AlertCircle size={15} />
                <span>{aiError}</span>
              </div>
            )}

            <div className="ws-chat-feed">
              {aiMessages.length === 0 && !aiLoading && (
                <div className="ws-chat-empty">
                  <p>
                    Ask Gemini to summarize <strong>{activeNote?.title}</strong>, extract exam definitions, or explain difficult sections.
                  </p>
                </div>
              )}

              {aiMessages.map((msg) => (
                <div key={msg.id} className={`ws-chat-msg is-${msg.role}`}>
                  <div className="ws-chat-text">{msg.text}</div>
                  {msg.role === 'assistant' && activeNote && (
                    <button
                      type="button"
                      className="ws-link-btn ws-append-btn"
                      onClick={() =>
                        onUpdateNote(activeNote.id, {
                          content: `${activeNote.content}\n\n---\n### AI Study Note\n${msg.text}`,
                        })
                      }
                    >
                      + Append to Note
                    </button>
                  )}
                </div>
              ))}

              {aiLoading && (
                <div className="ws-skeleton-stack" aria-busy="true">
                  <div className="ws-skeleton-line" style={{ width: '85%' }} />
                  <div className="ws-skeleton-line" style={{ width: '72%' }} />
                  <div className="ws-skeleton-line" style={{ width: '90%' }} />
                </div>
              )}
            </div>

            <form className="ws-chat-form" onSubmit={handleChatSubmit}>
              <input
                type="text"
                className="ws-input"
                placeholder="Ask a question about this note..."
                value={chatInput}
                onChange={(e) => setChatInput(e.target.value)}
                disabled={aiLoading}
              />
              <button
                type="submit"
                className="ws-btn ws-btn-primary ws-btn-sm"
                disabled={aiLoading || !chatInput.trim()}
                aria-label="Send question"
              >
                <Send size={15} />
              </button>
            </form>
          </section>
        </div>
      )}

      {/* SUB-TAB 2: AUTO FLASHCARDS & QUIZ GENERATOR */}
      {subTab === 'studyset' && (
        <div className="ws-stack">
          <div className="ws-card ws-studyset-banner">
            <div>
              <p className="ws-section-eyebrow">Active Recall &amp; Assessment</p>
              <h2 className="ws-section-heading">{activeNote?.title || 'Select a note'}</h2>
            </div>
            <button
              type="button"
              className="ws-btn ws-btn-primary"
              disabled={setLoading || !activeNote}
              onClick={handleGenerateStudySet}
            >
              <Sparkles size={16} />
              <span>
                {setLoading
                  ? 'Generating Flashcards & Quiz...'
                  : 'Generate Study Set'}
              </span>
            </button>
          </div>

          {setError && (
            <div className="ws-alert-error" role="alert">
              <AlertCircle size={16} />
              <span>{setError}</span>
            </div>
          )}

          {setLoading && (
            <div className="ws-card ws-skeleton-stack" aria-busy="true">
              <div className="ws-skeleton-line" style={{ width: '40%', height: '20px' }} />
              <div className="ws-skeleton-line" style={{ width: '100%', height: '140px' }} />
              <div className="ws-skeleton-line" style={{ width: '75%' }} />
            </div>
          )}

          {!setLoading && !activeStudySet && (
            <div className="ws-card ws-empty-box">
              <Layers size={28} />
              <h3>No Study Set Generated Yet</h3>
              <p className="ws-muted-xs">
                Click <strong>Generate Study Set</strong> to build spaced-repetition flip cards and a multiple-choice quiz from your current note using Gemini.
              </p>
            </div>
          )}

          {!setLoading && activeStudySet && (
            <div className="ws-grid-2">
              {/* Spaced Repetition Flip Cards */}
              <section className="ws-card" aria-label="Spaced Repetition Flashcards">
                <div className="ws-card-header">
                  <div>
                    <p className="ws-section-eyebrow">Memory Retention</p>
                    <h3 className="ws-section-heading">Spaced-Repetition Flashcards</h3>
                  </div>
                  <span className="ws-muted-xs tabular-nums">
                    Card {(cardIndex % activeStudySet.flashcards.length) + 1} /{' '}
                    {activeStudySet.flashcards.length}
                  </span>
                </div>

                {currentCard && (
                  <>
                    <button
                      type="button"
                      className={`ws-flashcard ${flipped ? 'is-flipped' : ''}`}
                      onClick={() => setFlipped((f) => !f)}
                    >
                      <span className="ws-flashcard-badge">
                        {flipped ? 'ANSWER' : currentCard.topic}
                      </span>
                      <p className="ws-flashcard-content">
                        {flipped ? currentCard.back : currentCard.front}
                      </p>
                      <span className="ws-muted-xs">
                        {flipped ? 'Rate recall below' : 'Click card to flip'}
                      </span>
                    </button>

                    <div className="ws-srs-controls">
                      {(['hard', 'good', 'easy'] as const).map((rating) => (
                        <button
                          key={rating}
                          type="button"
                          className={`ws-btn ws-srs-btn is-${rating}`}
                          onClick={() => {
                            onRateFlashcard(activeNote.id, currentCard.id, rating);
                            setFlipped(false);
                            setCardIndex(
                              (i) => (i + 1) % activeStudySet.flashcards.length
                            );
                          }}
                        >
                          {rating === 'hard'
                            ? 'Hard'
                            : rating === 'good'
                            ? 'Good'
                            : 'Easy'}
                        </button>
                      ))}
                    </div>
                  </>
                )}
              </section>

              {/* Practice Quiz */}
              <section className="ws-card" aria-label="Multiple Choice Practice Quiz">
                <div className="ws-card-header">
                  <div>
                    <p className="ws-section-eyebrow">Self-Check Exam</p>
                    <h3 className="ws-section-heading">Practice Quiz</h3>
                  </div>
                  {quizScore && (
                    <span className="ws-streak-count tabular-nums">
                      Score: {quizScore.correct} / {quizScore.total}
                    </span>
                  )}
                </div>

                <div className="ws-quiz-list">
                  {activeStudySet.quiz.map((q, qIdx) => {
                    const chosen = quizAnswers[q.id];
                    return (
                      <div key={q.id} className="ws-quiz-item">
                        <p className="ws-quiz-q">
                          <span className="tabular-nums">{qIdx + 1}.</span> {q.question}
                        </p>
                        <div className="ws-quiz-options">
                          {q.options.map((opt, optIdx) => {
                            const isSelected = chosen === optIdx;
                            const isCorrect = optIdx === q.correctIndex;
                            let stateCls = '';
                            if (quizSubmitted) {
                              if (isCorrect) stateCls = 'is-correct';
                              else if (isSelected && !isCorrect) stateCls = 'is-wrong';
                            } else if (isSelected) {
                              stateCls = 'is-selected';
                            }
                            return (
                              <button
                                key={optIdx}
                                type="button"
                                disabled={quizSubmitted}
                                className={`ws-quiz-opt ${stateCls}`}
                                onClick={() =>
                                  setQuizAnswers((prev) => ({
                                    ...prev,
                                    [q.id]: optIdx,
                                  }))
                                }
                              >
                                {opt}
                              </button>
                            );
                          })}
                        </div>
                        {quizSubmitted && q.explanation && (
                          <p className="ws-quiz-explain">{q.explanation}</p>
                        )}
                      </div>
                    );
                  })}
                </div>

                <div className="ws-quiz-footer">
                  {!quizSubmitted ? (
                    <button
                      type="button"
                      className="ws-btn ws-btn-primary"
                      onClick={() => setQuizSubmitted(true)}
                    >
                      Grade Quiz
                    </button>
                  ) : (
                    <button
                      type="button"
                      className="ws-btn ws-btn-secondary"
                      onClick={() => {
                        setQuizAnswers({});
                        setQuizSubmitted(false);
                      }}
                    >
                      Retake Quiz
                    </button>
                  )}
                </div>
              </section>
            </div>
          )}
        </div>
      )}

      {/* SUB-TAB 3: AUDIO LECTURE TRANSCRIBER */}
      {subTab === 'transcriber' && (
        <div className="ws-stack">
          <section className="ws-card ws-transcriber-controls">
            <div>
              <p className="ws-section-eyebrow">Lecture Capture &amp; Key Hints</p>
              <h2 className="ws-section-heading">Audio Lecture Transcriber</h2>
              <p className="ws-muted-xs">
                Record live via microphone or upload an audio lecture file. Gemini generates a timestamped transcript and Key Exam Hints.
              </p>
            </div>
            <div className="ws-header-actions">
              <button
                type="button"
                className={`ws-btn ${isRecording ? 'ws-btn-danger' : 'ws-btn-primary'}`}
                onClick={toggleMicRecording}
                disabled={transcribeLoading}
              >
                {isRecording ? <MicOff size={16} /> : <Mic size={16} />}
                <span className="tabular-nums">
                  {isRecording
                    ? `Stop Recording (${recordSeconds}s)`
                    : 'Record Microphone'}
                </span>
              </button>

              <label className="ws-btn ws-btn-secondary ws-file-btn">
                <Upload size={15} />
                <span>Upload Audio File</span>
                <input
                  type="file"
                  accept="audio/*"
                  hidden
                  disabled={transcribeLoading || isRecording}
                  onChange={handleAudioFileUpload}
                />
              </label>
            </div>
          </section>

          {transcribeError && (
            <div className="ws-alert-error" role="alert">
              <AlertCircle size={16} />
              <span>{transcribeError}</span>
            </div>
          )}

          {transcribeLoading && (
            <div className="ws-card ws-skeleton-stack" aria-busy="true">
              <p className="ws-label-sm">Transcribing audio &amp; extracting exam hints...</p>
              <div className="ws-skeleton-line" style={{ width: '90%' }} />
              <div className="ws-skeleton-line" style={{ width: '80%' }} />
              <div className="ws-skeleton-line" style={{ width: '65%' }} />
            </div>
          )}

          {transcripts.length === 0 && !transcribeLoading ? (
            <div className="ws-card ws-empty-box">
              <Mic size={28} />
              <h3>No Lecture Transcripts Yet</h3>
              <p className="ws-muted-xs">
                Record a short spoken lecture note or upload an MP3/WAV/WebM file to extract timestamped notes and exam hints.
              </p>
            </div>
          ) : (
            transcripts.map((rec) => (
              <article key={rec.id} className="ws-card ws-stack-sm">
                <div className="ws-card-header">
                  <div>
                    <h3 className="ws-card-title">{rec.title}</h3>
                    <p className="ws-muted-xs">{rec.createdAt}</p>
                  </div>
                  <button
                    type="button"
                    className="ws-btn ws-btn-secondary ws-btn-sm"
                    onClick={() => {
                      const md = `# ${rec.title}\n\n## Summary\n${rec.summary}\n\n## Key Exam Hints\n${rec.examHints
                        .map((h) => `- ${h}`)
                        .join('\n')}\n\n## Transcript\n${rec.segments
                        .map((s) => `- **${s.timestamp}** ${s.text}`)
                        .join('\n')}`;
                      onCreateNote(rec.title, 'Lecture Transcript', md);
                      setSubTab('reader');
                    }}
                  >
                    Save as Note
                  </button>
                </div>

                {rec.examHints.length > 0 && (
                  <div className="ws-exam-hints-box">
                    <p className="ws-label-sm">Key Exam Hints</p>
                    <ul>
                      {rec.examHints.map((hint, idx) => (
                        <li key={idx}>{hint}</li>
                      ))}
                    </ul>
                  </div>
                )}

                <div className="ws-transcript-segments">
                  {rec.segments.map((seg, idx) => (
                    <div key={idx} className="ws-transcript-row">
                      <span className="ws-timestamp-tag tabular-nums">
                        {seg.timestamp}
                      </span>
                      <span>{seg.text}</span>
                    </div>
                  ))}
                </div>
              </article>
            ))
          )}
        </div>
      )}

      {/* SUB-TAB 4: VISUAL MIND MAP (GRAPH VIEW) */}
      {subTab === 'graph' && (
        <section className="ws-card">
          <div className="ws-card-header">
            <div>
              <p className="ws-section-eyebrow">Connected Concepts</p>
              <h2 className="ws-section-heading">Visual Mind Map (Knowledge Graph)</h2>
            </div>
          </div>
          <MindMapGraph
            notes={notes}
            activeNoteId={activeNote?.id || ''}
            onSelectNote={(id) => {
              onSelectNote(id);
              setSubTab('reader');
            }}
          />
        </section>
      )}
    </div>
  );
};
