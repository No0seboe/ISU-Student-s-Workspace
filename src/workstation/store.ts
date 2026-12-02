import type {
  CourseItem,
  DailyActivity,
  DeadlineItem,
  DockShortcut,
  FocusTask,
  GradeComponent,
  NoteItem,
  WorkstationData,
} from './types';

export const WORKSTATION_STORAGE_KEY = 'isu_student_workstation_v1';

function isoOffsetDays(offsetDays: number): string {
  const date = new Date();
  date.setHours(12, 0, 0, 0);
  date.setDate(date.getDate() + offsetDays);
  return date.toISOString().slice(0, 10);
}

export function getTodayIso(): string {
  return isoOffsetDays(0);
}

export function createSeedData(): WorkstationData {
  const notes: NoteItem[] = [
    {
      id: 'note-uts-1',
      title: 'Philosophical Perspectives of the Self',
      subject: 'GE 1064',
      updatedAt: new Date().toISOString(),
      content: `# Philosophical Perspectives of the Self

## Core Thinkers
- **Socrates**: *"An unexamined life is not worth living."* Emphasizes introspection and the dual nature of body and soul.
- **René Descartes**: *Cogito, ergo sum* ("I think, therefore I am"). Mind-body dualism places rational consciousness at the center of identity.
- **John Locke**: Personal identity is grounded in continuity of memory and consciousness (see [[Sociological & Digital Self]]).

## Exam Preparation Notes
Compare rationalist vs. empiricist views of identity and connect how modern cognitive models relate to [[Memory & Spaced Repetition]].`,
    },
    {
      id: 'note-uts-2',
      title: 'Sociological & Digital Self',
      subject: 'GE 1064',
      updatedAt: new Date(Date.now() - 3600_000 * 5).toISOString(),
      content: `# Sociological & Digital Self

## Key Frameworks
- **Charles Horton Cooley**: *Looking-Glass Self* — we form identity by imagining how others perceive and evaluate us.
- **George Herbert Mead**: Distinction between the spontaneous **"I"** and the socialized **"Me"**.
- **Digital Identity**: Curated online personas interact with offline self-concept. Relates directly to [[Philosophical Perspectives of the Self]] and [[Community Civic Ethics]].`,
    },
    {
      id: 'note-dsa-1',
      title: 'Trees, Heaps & Graph Traversal',
      subject: 'IT 204',
      updatedAt: new Date(Date.now() - 3600_000 * 14).toISOString(),
      content: `# Trees, Heaps & Graph Traversal

## Complexity Reference
- **Binary Search Tree (Balanced)**: Search/Insert/Delete in $O(\\log n)$.
- **Breadth-First Search (BFS)**: Uses a FIFO queue; guarantees shortest path in unweighted graphs. Time: $O(V + E)$.
- **Depth-First Search (DFS)**: Uses recursion/stack; foundational for topological sort and cycle detection.

## Study Links
Review active recall questions using [[Memory & Spaced Repetition]] and apply traversal to [[Discrete Graph Proofs]].`,
    },
    {
      id: 'note-math-1',
      title: 'Discrete Graph Proofs',
      subject: 'MATH 112',
      updatedAt: new Date(Date.now() - 3600_000 * 28).toISOString(),
      content: `# Discrete Graph Proofs

## Handshaking Lemma
In any undirected graph $G = (V, E)$, the sum of all vertex degrees equals twice the number of edges:
$$\\sum_{v \\in V} \\deg(v) = 2|E|$$

## Applications
- Every graph has an even number of odd-degree vertices.
- Connects directly to traversal implementations in [[Trees, Heaps & Graph Traversal]].`,
    },
    {
      id: 'note-nstp-1',
      title: 'Community Civic Ethics',
      subject: 'NSTP 2',
      updatedAt: new Date(Date.now() - 3600_000 * 42).toISOString(),
      content: `# Community Civic Ethics & CWTS Planning

## SMART-Green Immersion Goals
1. Needs assessment with Roxas barangay youth leaders.
2. Sustainable waste sorting & tree-planting logistics.
3. Reflection linking civic responsibility to [[Sociological & Digital Self]].`,
    },
    {
      id: 'note-study-1',
      title: 'Memory & Spaced Repetition',
      subject: 'Study Methods',
      updatedAt: new Date(Date.now() - 3600_000 * 60).toISOString(),
      content: `# Memory & Spaced Repetition

## Active Recall Protocol
- Test yourself before re-reading to strengthen retrieval pathways.
- Schedule reviews at expanding intervals: **1 day → 3 days → 7 days → 14 days**.
- Pair 25-minute Pomodoro sprints with flashcards for [[Trees, Heaps & Graph Traversal]] and [[Philosophical Perspectives of the Self]].`,
    },
  ];

  const deadlines: DeadlineItem[] = [
    {
      id: 'dl-1',
      title: 'Understanding the Self — Reflection Essay',
      courseCode: 'GE 1064',
      dueDate: isoOffsetDays(0),
      type: 'Assignment',
      completed: false,
    },
    {
      id: 'dl-2',
      title: 'Data Structures Lab: BFS & DFS Visualizer',
      courseCode: 'IT 204',
      dueDate: isoOffsetDays(1),
      type: 'Lab',
      completed: false,
    },
    {
      id: 'dl-3',
      title: 'Discrete Math — Graph Theory Quiz 3',
      courseCode: 'MATH 112',
      dueDate: isoOffsetDays(1),
      type: 'Quiz',
      completed: false,
    },
    {
      id: 'dl-4',
      title: 'NSTP 2 Community Immersion Proposal',
      courseCode: 'NSTP 2',
      dueDate: isoOffsetDays(4),
      type: 'Project',
      completed: false,
    },
    {
      id: 'dl-5',
      title: 'IT 204 Midterm Practical Examination',
      courseCode: 'IT 204',
      dueDate: isoOffsetDays(6),
      type: 'Exam',
      completed: false,
    },
  ];

  const courses: CourseItem[] = [
    {
      id: 'course-1064',
      code: 'GE 1064',
      title: 'Understanding the Self',
      instructor: 'Prof. Elena R. Bautista',
      schedule: 'Mon / Wed · 08:30 AM – 10:00 AM',
      units: 3,
      targetGrade: 92,
      components: [
        { id: 'c1-1', name: 'Prelim Exam & Quizzes', weight: 25, score: 91 },
        { id: 'c1-2', name: 'Midterm Assessment', weight: 25, score: 89 },
        { id: 'c1-3', name: 'Reflection Papers', weight: 20, score: 95 },
        { id: 'c1-4', name: 'Final Examination', weight: 30, score: null },
      ],
    },
    {
      id: 'course-it204',
      code: 'IT 204',
      title: 'Data Structures & Algorithms',
      instructor: 'Dr. Clarissa T. Mendoza',
      schedule: 'Tue / Thu · 10:00 AM – 12:00 PM',
      units: 3,
      targetGrade: 90,
      components: [
        { id: 'c2-1', name: 'Laboratory Exercises', weight: 30, score: 93 },
        { id: 'c2-2', name: 'Prelim Practical', weight: 20, score: 86 },
        { id: 'c2-3', name: 'Midterm Practical', weight: 25, score: null },
        { id: 'c2-4', name: 'Final Capstone & Exam', weight: 25, score: null },
      ],
    },
    {
      id: 'course-nstp2',
      code: 'NSTP 2',
      title: 'CWTS / Civic Welfare Training',
      instructor: 'Engr. Marco V. Dela Cruz',
      schedule: 'Saturday · 07:30 AM – 10:30 AM',
      units: 3,
      targetGrade: 95,
      components: [
        { id: 'c3-1', name: 'Civic Orientation Module', weight: 25, score: 96 },
        { id: 'c3-2', name: 'Community Immersion Plan', weight: 25, score: 94 },
        { id: 'c3-3', name: 'Field Implementation', weight: 30, score: null },
        { id: 'c3-4', name: 'Final Portfolio', weight: 20, score: null },
      ],
    },
    {
      id: 'course-math112',
      code: 'MATH 112',
      title: 'Discrete Mathematics',
      instructor: 'Prof. Ramon S. Villanueva',
      schedule: 'Mon / Wed · 01:30 PM – 03:00 PM',
      units: 3,
      targetGrade: 88,
      components: [
        { id: 'c4-1', name: 'Problem Sets', weight: 25, score: 88 },
        { id: 'c4-2', name: 'Quiz Series', weight: 25, score: 84 },
        { id: 'c4-3', name: 'Midterm Exam', weight: 25, score: null },
        { id: 'c4-4', name: 'Final Exam', weight: 25, score: null },
      ],
    },
  ];

  const focusTasks: FocusTask[] = [
    {
      id: 'ft-1',
      title: 'Draft GE 1064 reflection essay outline',
      courseCode: 'GE 1064',
      estimatedPomodoros: 2,
      completedPomodoros: 1,
      done: false,
    },
    {
      id: 'ft-2',
      title: 'Implement BFS shortest-path queue in IT 204 lab',
      courseCode: 'IT 204',
      estimatedPomodoros: 3,
      completedPomodoros: 1,
      done: false,
    },
    {
      id: 'ft-3',
      title: 'Review Handshaking Lemma proof problems',
      courseCode: 'MATH 112',
      estimatedPomodoros: 2,
      completedPomodoros: 2,
      done: true,
    },
  ];

  const dockShortcuts: DockShortcut[] = [
    {
      id: 'dock-2',
      label: 'Cloud Drive',
      url: 'https://drive.google.com',
      icon: 'drive',
      action: 'open-url',
    },
    {
      id: 'dock-3',
      label: 'Google Docs',
      url: 'https://docs.google.com',
      icon: 'docs',
      action: 'open-url',
    },
    {
      id: 'dock-4',
      label: 'Scholar Library',
      url: 'https://scholar.google.com',
      icon: 'library',
      action: 'open-url',
    },
    {
      id: 'dock-5',
      label: 'GWA Calculator',
      url: '#academics',
      icon: 'calc',
      action: 'open-calc',
    },
  ];

  const activityLog: DailyActivity[] = [
    { date: isoOffsetDays(-6), focusMinutes: 50, flashcardsReviewed: 12, tasksCompleted: 2 },
    { date: isoOffsetDays(-5), focusMinutes: 75, flashcardsReviewed: 18, tasksCompleted: 3 },
    { date: isoOffsetDays(-4), focusMinutes: 25, flashcardsReviewed: 8, tasksCompleted: 1 },
    { date: isoOffsetDays(-3), focusMinutes: 100, flashcardsReviewed: 24, tasksCompleted: 4 },
    { date: isoOffsetDays(-2), focusMinutes: 60, flashcardsReviewed: 15, tasksCompleted: 2 },
    { date: isoOffsetDays(-1), focusMinutes: 85, flashcardsReviewed: 20, tasksCompleted: 3 },
    { date: isoOffsetDays(0), focusMinutes: 45, flashcardsReviewed: 10, tasksCompleted: 1 },
  ];

  return {
    theme: 'midnight-glass',
    activeTab: 'dashboard',
    sidebarCollapsed: false,
    notes,
    activeNoteId: notes[0].id,
    studySets: {},
    transcripts: [],
    deadlines,
    courses,
    focusTasks,
    citations: [],
    dockShortcuts,
    activityLog,
    ambientVolumes: {
      brownNoise: 0,
      softRain: 0,
      library: 0,
      lofi: 0,
    },
    streakDays: 7,
  };
}

export function loadWorkstationData(): WorkstationData {
  const seed = createSeedData();
  try {
    const raw = window.localStorage.getItem(WORKSTATION_STORAGE_KEY);
    if (!raw) return seed;
    const parsed = JSON.parse(raw) as Partial<WorkstationData>;
    return {
      ...seed,
      ...parsed,
      notes: Array.isArray(parsed.notes) && parsed.notes.length > 0 ? parsed.notes : seed.notes,
      deadlines: Array.isArray(parsed.deadlines) ? parsed.deadlines : seed.deadlines,
      courses: Array.isArray(parsed.courses) && parsed.courses.length > 0 ? parsed.courses : seed.courses,
      focusTasks: Array.isArray(parsed.focusTasks) ? parsed.focusTasks : seed.focusTasks,
      dockShortcuts:
        Array.isArray(parsed.dockShortcuts) && parsed.dockShortcuts.length > 0
          ? parsed.dockShortcuts.filter(
              (item) =>
                item.id !== 'dock-1' &&
                item.label.trim().toLowerCase() !== 'isu portal'
            )
          : seed.dockShortcuts,
      activityLog:
        Array.isArray(parsed.activityLog) && parsed.activityLog.length > 0
          ? parsed.activityLog
          : seed.activityLog,
      ambientVolumes: {
        ...seed.ambientVolumes,
        ...(parsed.ambientVolumes || {}),
      },
      studySets: parsed.studySets && typeof parsed.studySets === 'object' ? parsed.studySets : {},
      transcripts: Array.isArray(parsed.transcripts) ? parsed.transcripts : [],
      citations: Array.isArray(parsed.citations) ? parsed.citations : [],
    };
  } catch {
    return seed;
  }
}

export function saveWorkstationData(data: WorkstationData): void {
  try {
    window.localStorage.setItem(WORKSTATION_STORAGE_KEY, JSON.stringify(data));
  } catch {
    // Ignore storage quota errors
  }
}

// =========================================================================
// Pure Academic & Productivity Logic Helpers (Tested)
// =========================================================================

export function parseWikiLinks(content: string): string[] {
  const matches = new Set<string>();
  const regex = /\[\[([^[\]]+)\]\]/g;
  let match: RegExpExecArray | null = regex.exec(content);
  while (match) {
    const clean = match[1].trim();
    if (clean) matches.add(clean);
    match = regex.exec(content);
  }
  return Array.from(matches);
}

export function getDeadlineUrgency(
  dueDateIso: string,
  nowDate: Date = new Date()
): 'overdue' | 'today' | 'soon' | 'upcoming' {
  const startToday = new Date(nowDate);
  startToday.setHours(0, 0, 0, 0);
  const due = new Date(`${dueDateIso}T00:00:00`);
  if (Number.isNaN(due.getTime())) return 'upcoming';
  const diffDays = Math.round((due.getTime() - startToday.getTime()) / 86_400_000);
  if (diffDays < 0) return 'overdue';
  if (diffDays === 0) return 'today';
  if (diffDays < 3) return 'soon';
  return 'upcoming';
}

export interface ClusterWarning {
  hasCluster: boolean;
  count: number;
  windowStart: string;
  windowEnd: string;
  items: DeadlineItem[];
}

/**
 * Detects if 3 or more incomplete deadlines fall within any 48-hour (2-day) window.
 */
export function detectDeadlineCluster(deadlines: DeadlineItem[]): ClusterWarning {
  const active = deadlines
    .filter((d) => !d.completed && /^\d{4}-\d{2}-\d{2}$/.test(d.dueDate))
    .map((d) => ({
      item: d,
      ms: new Date(`${d.dueDate}T12:00:00`).getTime(),
    }))
    .filter((entry) => !Number.isNaN(entry.ms))
    .sort((a, b) => a.ms - b.ms);

  const WINDOW_MS = 48 * 3600 * 1000;
  let best: typeof active = [];

  for (let i = 0; i < active.length; i += 1) {
    const group = [active[i]];
    for (let j = i + 1; j < active.length; j += 1) {
      if (active[j].ms - active[i].ms <= WINDOW_MS) {
        group.push(active[j]);
      } else {
        break;
      }
    }
    if (group.length > best.length) {
      best = group;
    }
  }

  if (best.length >= 3) {
    return {
      hasCluster: true,
      count: best.length,
      windowStart: best[0].item.dueDate,
      windowEnd: best[best.length - 1].item.dueDate,
      items: best.map((g) => g.item),
    };
  }

  return {
    hasCluster: false,
    count: best.length,
    windowStart: '',
    windowEnd: '',
    items: [],
  };
}

export function percentageToPhilippineGwa(percent: number): number {
  if (percent >= 97) return 1.0;
  if (percent >= 94) return 1.25;
  if (percent >= 91) return 1.5;
  if (percent >= 88) return 1.75;
  if (percent >= 85) return 2.0;
  if (percent >= 82) return 2.25;
  if (percent >= 79) return 2.5;
  if (percent >= 76) return 2.75;
  if (percent >= 75) return 3.0;
  return 5.0;
}

export interface CourseGradeSummary {
  totalWeight: number;
  completedWeight: number;
  remainingWeight: number;
  currentWeightedAverage: number | null;
  earnedPoints: number;
  neededOnRemaining: number | null;
  isTargetAchievable: boolean;
  projectedGwa: number | null;
}

export function calculateCourseSimulation(
  components: GradeComponent[],
  targetPercent: number
): CourseGradeSummary {
  const totalWeight = components.reduce((sum, c) => sum + Math.max(0, Number(c.weight) || 0), 0);
  let completedWeight = 0;
  let earnedPoints = 0;

  for (const c of components) {
    const w = Math.max(0, Number(c.weight) || 0);
    if (c.score !== null && !Number.isNaN(Number(c.score))) {
      completedWeight += w;
      earnedPoints += (Number(c.score) * w) / 100;
    }
  }

  const effectiveTotal = totalWeight > 0 ? totalWeight : 100;
  const remainingWeight = Math.max(0, effectiveTotal - completedWeight);
  const currentWeightedAverage =
    completedWeight > 0 ? (earnedPoints / completedWeight) * 100 : null;

  const targetPoints = (targetPercent * effectiveTotal) / 100;
  let neededOnRemaining: number | null = null;
  let isTargetAchievable = true;

  if (remainingWeight > 0) {
    neededOnRemaining = ((targetPoints - earnedPoints) / remainingWeight) * 100;
    isTargetAchievable = neededOnRemaining <= 100;
  } else {
    isTargetAchievable = (currentWeightedAverage ?? 0) >= targetPercent;
  }

  const projectedGwa =
    currentWeightedAverage !== null
      ? percentageToPhilippineGwa(currentWeightedAverage)
      : null;

  return {
    totalWeight,
    completedWeight,
    remainingWeight,
    currentWeightedAverage,
    earnedPoints,
    neededOnRemaining,
    isTargetAchievable,
    projectedGwa,
  };
}

export function calculateOverallGwa(courses: CourseItem[]): {
  gwa: number | null;
  averagePercent: number | null;
  totalUnits: number;
} {
  let weightedGwaSum = 0;
  let weightedPctSum = 0;
  let countedUnits = 0;
  let totalUnits = 0;

  for (const course of courses) {
    const units = Math.max(0, Number(course.units) || 0);
    totalUnits += units;
    const sim = calculateCourseSimulation(course.components, course.targetGrade);
    if (sim.currentWeightedAverage !== null && sim.projectedGwa !== null && units > 0) {
      weightedGwaSum += sim.projectedGwa * units;
      weightedPctSum += sim.currentWeightedAverage * units;
      countedUnits += units;
    }
  }

  if (countedUnits === 0) {
    return { gwa: null, averagePercent: null, totalUnits };
  }

  return {
    gwa: Number((weightedGwaSum / countedUnits).toFixed(2)),
    averagePercent: Number((weightedPctSum / countedUnits).toFixed(1)),
    totalUnits,
  };
}

export function sanitizeExternalUrl(rawUrl: string): string | null {
  const trimmed = String(rawUrl || '').trim();
  if (!trimmed) return null;
  if (trimmed === '#academics') return trimmed;
  try {
    const withProtocol = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
    const parsed = new URL(withProtocol);
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
      return null;
    }
    return parsed.toString();
  } catch {
    return null;
  }
}
