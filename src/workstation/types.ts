export type NavTabId =
  | 'dashboard'
  | 'study'
  | 'focus'
  | 'academics'
  | 'group';

export type ThemeId = 'midnight-glass' | 'retro-monochrome' | 'minimalist-paper';

export interface StudentSession {
  uid?: string;
  firstName: string;
  fullName: string;
  email: string;
  studentNumber: string;
  program: string;
  campus: string;
  photoURL?: string;
  authProvider?: 'google' | 'gmail-portal';
}

export interface DeadlineItem {
  id: string;
  title: string;
  courseCode: string;
  dueDate: string; // YYYY-MM-DD
  type: 'Exam' | 'Assignment' | 'Project' | 'Quiz' | 'Lab';
  completed: boolean;
}

export interface NoteItem {
  id: string;
  title: string;
  subject: string;
  content: string;
  updatedAt: string;
  sourceFileName?: string;
}

export interface FlashcardItem {
  id: string;
  noteId: string;
  topic: string;
  front: string;
  back: string;
  difficulty: 'new' | 'hard' | 'good' | 'easy';
  reviewCount: number;
  lastReviewed?: string;
}

export interface QuizQuestion {
  id: string;
  question: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

export interface StudySet {
  noteId: string;
  noteTitle: string;
  generatedAt: string;
  flashcards: FlashcardItem[];
  quiz: QuizQuestion[];
}

export interface TranscriptRecord {
  id: string;
  title: string;
  createdAt: string;
  summary: string;
  segments: Array<{ timestamp: string; text: string }>;
  examHints: string[];
}

export interface FocusTask {
  id: string;
  title: string;
  courseCode: string;
  estimatedPomodoros: number;
  completedPomodoros: number;
  done: boolean;
}

export interface GradeComponent {
  id: string;
  name: string;
  weight: number; // percentage 0-100
  score: number | null; // 0-100 or null if not yet taken
}

export interface CourseItem {
  id: string;
  code: string;
  title: string;
  instructor: string;
  schedule: string;
  units: number;
  targetGrade: number; // percentage 0-100
  components: GradeComponent[];
}

export interface CitationItem {
  id: string;
  sourceInput: string;
  sourceType: 'url' | 'book' | 'article';
  apa: string;
  mla: string;
  ieee: string;
  inTextApa: string;
  createdAt: string;
}

export interface DockShortcut {
  id: string;
  label: string;
  url: string;
  icon: 'portal' | 'drive' | 'calc' | 'docs' | 'library' | 'link';
  action?: 'open-calc' | 'open-url';
}

export interface DailyActivity {
  date: string; // YYYY-MM-DD
  focusMinutes: number;
  flashcardsReviewed: number;
  tasksCompleted: number;
}

export interface PomodoroState {
  mode: 'focus' | 'break';
  preset: '25/5' | '50/10' | 'custom';
  focusMinutes: number;
  breakMinutes: number;
  secondsLeft: number;
  running: boolean;
  linkedTaskId: string | null;
}

export interface AmbientVolumes {
  brownNoise: number; // 0-100
  softRain: number; // 0-100
  library: number; // 0-100
  lofi: number; // 0-100
}

export interface StudyRoomTask {
  id: string;
  title: string;
  assignee: string;
  done: boolean;
}

export interface StudyRoomState {
  roomCode: string;
  roomName: string;
  members: string[];
  scratchpad: string;
  tasks: StudyRoomTask[];
  timerRunning: boolean;
  timerSecondsLeft: number;
  timerDurationSeconds: number;
  updatedAt: number;
}

export interface WorkstationData {
  theme: ThemeId;
  activeTab: NavTabId;
  sidebarCollapsed: boolean;
  notes: NoteItem[];
  activeNoteId: string;
  studySets: Record<string, StudySet>;
  transcripts: TranscriptRecord[];
  deadlines: DeadlineItem[];
  courses: CourseItem[];
  focusTasks: FocusTask[];
  citations: CitationItem[];
  dockShortcuts: DockShortcut[];
  activityLog: DailyActivity[];
  ambientVolumes: AmbientVolumes;
  streakDays: number;
}
