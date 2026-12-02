import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  BookOpen,
  CalendarClock,
  CheckCircle2,
  Circle,
  Flame,
  GraduationCap,
  Layers,
  Plus,
  Timer,
  Trash2,
} from 'lucide-react';
import { detectDeadlineCluster, getDeadlineUrgency, getTodayIso } from '../store';
import type {
  CourseItem,
  DailyActivity,
  DeadlineItem,
  NavTabId,
  NoteItem,
} from '../types';
import { WorkstationSelect } from './WorkstationSelect';

interface DashboardViewProps {
  studentName: string;
  deadlines: DeadlineItem[];
  notes: NoteItem[];
  courses: CourseItem[];
  activityLog: DailyActivity[];
  streakDays: number;
  onToggleDeadline: (id: string) => void;
  onAddDeadline: (item: Omit<DeadlineItem, 'id' | 'completed'>) => void;
  onDeleteDeadline: (id: string) => void;
  onJumpToTab: (tab: NavTabId) => void;
  onOpenNote: (noteId: string) => void;
  onStartQuickFocus: () => void;
}

const URGENCY_LABELS = {
  overdue: 'Overdue',
  today: 'Due Today',
  soon: '< 3 Days',
  upcoming: 'Upcoming',
};

interface CircularStatRingProps {
  value: number;
  goal: number;
  displayValue: string;
  unit?: string;
}

const CircularStatRing: React.FC<CircularStatRingProps> = ({
  value,
  goal,
  displayValue,
  unit,
}) => {
  const radius = 26;
  const circumference = 2 * Math.PI * radius;
  const pct = Math.min(1, Math.max(0, goal > 0 ? value / goal : 0));
  const strokeDashoffset = circumference * (1 - pct);

  return (
    <div className="ws-stat-ring" aria-hidden="true">
      <svg width="68" height="68" viewBox="0 0 68 68">
        <circle
          cx="34"
          cy="34"
          r={radius}
          fill="none"
          stroke="var(--ws-border)"
          strokeWidth="5"
        />
        <circle
          cx="34"
          cy="34"
          r={radius}
          fill="none"
          stroke="var(--ws-accent)"
          strokeWidth="5"
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={strokeDashoffset}
          transform="rotate(-90 34 34)"
          className="ws-stat-ring-arc"
        />
      </svg>
      <span className="ws-stat-ring-val tabular-nums">
        {displayValue}
        {unit && <small>{unit}</small>}
      </span>
    </div>
  );
};

export const DashboardView: React.FC<DashboardViewProps> = ({
  studentName,
  deadlines,
  notes,
  courses,
  activityLog,
  streakDays,
  onToggleDeadline,
  onAddDeadline,
  onDeleteDeadline,
  onJumpToTab,
  onOpenNote,
  onStartQuickFocus,
}) => {
  const [showAddForm, setShowAddForm] = useState(false);
  const [newTitle, setNewTitle] = useState('');
  const [newCourse, setNewCourse] = useState(courses[0]?.code || 'GE 1064');
  const [newDueDate, setNewDueDate] = useState(getTodayIso());
  const [newType, setNewType] = useState<DeadlineItem['type']>('Assignment');

  const sortedDeadlines = useMemo(() => {
    return [...deadlines].sort((a, b) => {
      if (a.completed !== b.completed) return a.completed ? 1 : -1;
      return a.dueDate.localeCompare(b.dueDate);
    });
  }, [deadlines]);

  const clusterWarning = useMemo(
    () => detectDeadlineCluster(deadlines),
    [deadlines]
  );

  // Build 7-day weekly workload bars starting today
  const weeklyBars = useMemo(() => {
    const bars: Array<{ iso: string; dayLabel: string; count: number }> = [];
    const base = new Date();
    base.setHours(12, 0, 0, 0);
    for (let i = 0; i < 7; i += 1) {
      const d = new Date(base);
      d.setDate(base.getDate() + i);
      const iso = d.toISOString().slice(0, 10);
      const dayLabel =
        i === 0
          ? 'Today'
          : d.toLocaleDateString('en-US', { weekday: 'short' });
      const count = deadlines.filter(
        (item) => !item.completed && item.dueDate === iso
      ).length;
      bars.push({ iso, dayLabel, count });
    }
    return bars;
  }, [deadlines]);

  const maxBar = Math.max(3, ...weeklyBars.map((b) => b.count));

  const todayStats = activityLog[activityLog.length - 1] || {
    date: getTodayIso(),
    focusMinutes: 0,
    flashcardsReviewed: 0,
    tasksCompleted: 0,
  };

  const weeklyTotals = useMemo(() => {
    return activityLog.reduce(
      (acc, day) => ({
        focusMinutes: acc.focusMinutes + day.focusMinutes,
        flashcardsReviewed: acc.flashcardsReviewed + day.flashcardsReviewed,
        tasksCompleted: acc.tasksCompleted + day.tasksCompleted,
      }),
      { focusMinutes: 0, flashcardsReviewed: 0, tasksCompleted: 0 }
    );
  }, [activityLog]);

  const latestNote = notes[0];
  const featuredCourse = courses[0];

  function handleAddSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!newTitle.trim() || !newDueDate) return;
    onAddDeadline({
      title: newTitle.trim(),
      courseCode: newCourse.trim() || 'GENERAL',
      dueDate: newDueDate,
      type: newType,
    });
    setNewTitle('');
    setShowAddForm(false);
  }

  return (
    <div className="ws-stack">
      {/* Header greeting */}
      <div className="ws-page-header">
        <div>
          <p className="ws-kicker">ISU Student Workstation</p>
          <h1 className="ws-page-title">Welcome back, {studentName}</h1>
        </div>
        <div className="ws-header-actions">
          <button
            type="button"
            className="ws-btn ws-btn-primary"
            onClick={onStartQuickFocus}
          >
            <Timer size={16} />
            <span>Start Focus Sprint</span>
          </button>
        </div>
      </div>

      {/* Quick Resume Cards */}
      <section aria-label="Quick Resume" className="ws-grid-3">
        <button
          type="button"
          className="ws-resume-card"
          onClick={() => latestNote && onOpenNote(latestNote.id)}
        >
          <div className="ws-resume-icon">
            <BookOpen size={18} />
          </div>
          <div className="ws-resume-body">
            <p className="ws-label-sm">Resume Recent Note</p>
            <p className="ws-resume-title">
              {latestNote ? latestNote.title : 'Create your first note'}
            </p>
            <p className="ws-muted-xs">
              {latestNote ? `${latestNote.subject} · Study & AI Suite` : 'Open Markdown Editor'}
            </p>
          </div>
          <span className="ws-resume-arrow-circle" aria-hidden="true">
            <ArrowRight size={14} className="ws-resume-arrow" />
          </span>
        </button>

        <button
          type="button"
          className="ws-resume-card"
          onClick={() => onJumpToTab('academics')}
        >
          <div className="ws-resume-icon">
            <GraduationCap size={18} />
          </div>
          <div className="ws-resume-body">
            <p className="ws-label-sm">Active Course Hub</p>
            <p className="ws-resume-title">
              {featuredCourse
                ? `${featuredCourse.code} · ${featuredCourse.title}`
                : 'Manage Courses'}
            </p>
            <p className="ws-muted-xs">
              {courses.length} enrolled subjects · GWA Simulator
            </p>
          </div>
          <span className="ws-resume-arrow-circle" aria-hidden="true">
            <ArrowRight size={14} className="ws-resume-arrow" />
          </span>
        </button>

        <button
          type="button"
          className="ws-resume-card"
          onClick={() => onJumpToTab('focus')}
        >
          <div className="ws-resume-icon">
            <Timer size={18} />
          </div>
          <div className="ws-resume-body">
            <p className="ws-label-sm">Deep Work Session</p>
            <p className="ws-resume-title">Pomodoro & Ambient Mixer</p>
            <p className="ws-muted-xs tabular-nums">
              {todayStats.focusMinutes} min focused today
            </p>
          </div>
          <span className="ws-resume-arrow-circle" aria-hidden="true">
            <ArrowRight size={14} className="ws-resume-arrow" />
          </span>
        </button>
      </section>

      {/* Main 2-column Bento */}
      <div className="ws-dashboard-grid">
        {/* Left: Smart Deadline & Workload Widget */}
        <section className="ws-card" aria-labelledby="deadline-widget-heading">
          <div className="ws-card-header">
            <div className="ws-card-title-row">
              <CalendarClock size={18} />
              <h2 id="deadline-widget-heading" className="ws-card-title">
                Smart Deadline &amp; Workload Radar
              </h2>
            </div>
            <button
              type="button"
              className="ws-btn ws-btn-ghost ws-btn-sm"
              onClick={() => setShowAddForm((prev) => !prev)}
            >
              <Plus size={14} />
              <span>Add Deadline</span>
            </button>
          </div>

          {clusterWarning.hasCluster && (
            <div className="ws-alert-warning" role="alert">
              <AlertTriangle size={16} />
              <div>
                <strong>Workload Cluster Warning:</strong> {clusterWarning.count}{' '}
                deadlines cluster within 48 hours ({clusterWarning.windowStart} to{' '}
                {clusterWarning.windowEnd}). Consider starting an early Focus Sprint.
              </div>
            </div>
          )}

          {showAddForm && (
            <form className="ws-inline-form" onSubmit={handleAddSubmit}>
              <input
                type="text"
                className="ws-input"
                placeholder="Assignment or exam title..."
                value={newTitle}
                onChange={(e) => setNewTitle(e.target.value)}
                required
              />
              <div className="ws-inline-form-row">
                <input
                  type="text"
                  className="ws-input"
                  placeholder="Course (e.g. IT 204)"
                  value={newCourse}
                  onChange={(e) => setNewCourse(e.target.value)}
                />
                <input
                  type="date"
                  className="ws-input tabular-nums"
                  value={newDueDate}
                  onChange={(e) => setNewDueDate(e.target.value)}
                  required
                />
                <WorkstationSelect
                  className="ws-input-sm"
                  value={newType}
                  ariaLabel="Deadline type"
                  onChange={(val) => setNewType(val as DeadlineItem['type'])}
                  options={[
                    { value: 'Assignment', label: 'Assignment' },
                    { value: 'Exam', label: 'Exam' },
                    { value: 'Quiz', label: 'Quiz' },
                    { value: 'Lab', label: 'Lab' },
                    { value: 'Project', label: 'Project' },
                  ]}
                />
                <button type="submit" className="ws-btn ws-btn-primary ws-btn-sm">
                  Save
                </button>
              </div>
            </form>
          )}

          {/* Weekly Workload Bar Chart */}
          <div className="ws-workload-chart" aria-label="7-day workload distribution">
            <div className="ws-workload-chart-header">
              <span className="ws-label-sm">7-Day Deadline Load</span>
              <span className="ws-muted-xs tabular-nums">
                {deadlines.filter((d) => !d.completed).length} active items
              </span>
            </div>
            <div className="ws-bar-chart-grid">
              {weeklyBars.map((bar) => {
                const heightPct = Math.max(10, Math.round((bar.count / maxBar) * 100));
                const isHeavy = bar.count >= 2;
                return (
                  <div key={bar.iso} className="ws-bar-col">
                    <span className="ws-bar-count tabular-nums">{bar.count}</span>
                    <div className="ws-bar-track">
                      <div
                        className={`ws-bar-fill ${isHeavy ? 'is-heavy' : ''}`}
                        style={{ height: `${bar.count === 0 ? 6 : heightPct}%` }}
                      />
                    </div>
                    <span className="ws-bar-label">{bar.dayLabel}</span>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Deadlines List */}
          <div className="ws-deadline-list">
            {sortedDeadlines.length === 0 ? (
              <p className="ws-empty-text">
                No deadlines scheduled yet. Add an assignment or parse a syllabus in Academics.
              </p>
            ) : (
              sortedDeadlines.map((item) => {
                const urgency = getDeadlineUrgency(item.dueDate);
                return (
                  <div
                    key={item.id}
                    className={`ws-deadline-row ${item.completed ? 'is-done' : ''}`}
                  >
                    <button
                      type="button"
                      className="ws-check-btn"
                      aria-label={`Mark ${item.title} ${item.completed ? 'incomplete' : 'complete'}`}
                      onClick={() => onToggleDeadline(item.id)}
                    >
                      {item.completed ? (
                        <CheckCircle2 size={18} />
                      ) : (
                        <Circle size={18} />
                      )}
                    </button>
                    <div className="ws-deadline-info">
                      <p className="ws-deadline-title">{item.title}</p>
                      <p className="ws-muted-xs tabular-nums">
                        {item.courseCode} · {item.type} · Due {item.dueDate}
                      </p>
                    </div>
                    {!item.completed && (
                      <span className={`ws-urgency-tag is-${urgency}`}>
                        {URGENCY_LABELS[urgency]}
                      </span>
                    )}
                    <button
                      type="button"
                      className="ws-icon-btn-sm"
                      aria-label={`Delete ${item.title}`}
                      onClick={() => onDeleteDeadline(item.id)}
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                );
              })
            )}
          </div>
        </section>

        {/* Right: Study Streak & Weekly Activity Heatmap */}
        <section className="ws-card" aria-labelledby="streak-widget-heading">
          <div className="ws-card-header">
            <div className="ws-card-title-row">
              <Flame size={18} />
              <h2 id="streak-widget-heading" className="ws-card-title">
                Study Streak &amp; Velocity
              </h2>
            </div>
            <span className="ws-streak-count tabular-nums">{streakDays} Day Streak</span>
          </div>

          <div className="ws-stats-trio">
            <div className="ws-stat-box">
              <CircularStatRing
                value={todayStats.focusMinutes}
                goal={120}
                displayValue={String(todayStats.focusMinutes)}
                unit="m"
              />
              <span className="ws-label-sm">Focus Today</span>
              <span className="ws-muted-xs tabular-nums">
                {weeklyTotals.focusMinutes}m this week
              </span>
            </div>
            <div className="ws-stat-box">
              <CircularStatRing
                value={todayStats.flashcardsReviewed}
                goal={25}
                displayValue={String(todayStats.flashcardsReviewed)}
              />
              <span className="ws-label-sm">Flashcards</span>
              <span className="ws-muted-xs tabular-nums">
                {weeklyTotals.flashcardsReviewed} reviewed / 7d
              </span>
            </div>
            <div className="ws-stat-box">
              <CircularStatRing
                value={todayStats.tasksCompleted}
                goal={6}
                displayValue={String(todayStats.tasksCompleted)}
              />
              <span className="ws-label-sm">Tasks Done</span>
              <span className="ws-muted-xs tabular-nums">
                {weeklyTotals.tasksCompleted} finished / 7d
              </span>
            </div>
          </div>

          {/* Weekly Activity Heatmap */}
          <div className="ws-heatmap-section">
            <div className="ws-workload-chart-header">
              <span className="ws-label-sm">Weekly Activity Heatmap</span>
              <span className="ws-muted-xs">Focus intensity</span>
            </div>
            <div className="ws-heatmap-grid">
              {activityLog.slice(-7).map((day) => {
                const intensity =
                  day.focusMinutes >= 80
                    ? 4
                    : day.focusMinutes >= 55
                    ? 3
                    : day.focusMinutes >= 25
                    ? 2
                    : day.focusMinutes > 0
                    ? 1
                    : 0;
                const label = new Date(`${day.date}T12:00:00`).toLocaleDateString(
                  'en-US',
                  { weekday: 'short' }
                );
                return (
                  <div
                    key={day.date}
                    className={`ws-heat-cell is-level-${intensity}`}
                    title={`${day.date}: ${day.focusMinutes}m focus, ${day.flashcardsReviewed} cards, ${day.tasksCompleted} tasks`}
                  >
                    <span className="ws-heat-day">{label}</span>
                    <span className="ws-heat-mins tabular-nums">{day.focusMinutes}m</span>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="ws-card-footer-note">
            <Layers size={15} />
            <span>
              Complete a Pomodoro sprint or review AI flashcards to keep your study streak active.
            </span>
          </div>
        </section>
      </div>
    </div>
  );
};
