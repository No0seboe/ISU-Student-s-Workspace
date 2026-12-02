import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Circle,
  Maximize2,
  Minimize2,
  Pause,
  Play,
  Plus,
  RotateCcw,
  Trash2,
  Volume2,
} from 'lucide-react';
import { detectDeadlineCluster, getDeadlineUrgency } from '../store';
import type {
  AmbientVolumes,
  DeadlineItem,
  FocusTask,
  PomodoroState,
} from '../types';

interface FocusViewProps {
  pomodoro: PomodoroState;
  tasks: FocusTask[];
  deadlines: DeadlineItem[];
  ambientVolumes: AmbientVolumes;
  deepWorkFullscreen: boolean;
  onToggleFullscreen: () => void;
  onToggleTimer: () => void;
  onResetTimer: () => void;
  onSwitchMode: (mode: 'focus' | 'break') => void;
  onSetPreset: (preset: '25/5' | '50/10' | 'custom', focusMin: number, breakMin: number) => void;
  onLinkTask: (taskId: string | null) => void;
  onAddTask: (title: string, courseCode: string, estimatedPomodoros: number) => void;
  onToggleTaskDone: (taskId: string) => void;
  onDeleteTask: (taskId: string) => void;
  onUpdateVolume: (key: keyof AmbientVolumes, val: number) => void;
}

export function formatClock(totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export const FocusView: React.FC<FocusViewProps> = ({
  pomodoro,
  tasks,
  deadlines,
  ambientVolumes,
  deepWorkFullscreen,
  onToggleFullscreen,
  onToggleTimer,
  onResetTimer,
  onSwitchMode,
  onSetPreset,
  onLinkTask,
  onAddTask,
  onToggleTaskDone,
  onDeleteTask,
  onUpdateVolume,
}) => {
  const [customFocus, setCustomFocus] = useState(pomodoro.focusMinutes);
  const [customBreak, setCustomBreak] = useState(pomodoro.breakMinutes);
  const [newTaskTitle, setNewTaskTitle] = useState('');
  const [newTaskCourse, setNewTaskCourse] = useState('IT 204');
  const [newTaskEst, setNewTaskEst] = useState(2);

  const totalDuration =
    (pomodoro.mode === 'focus' ? pomodoro.focusMinutes : pomodoro.breakMinutes) * 60;
  const progressRatio =
    totalDuration > 0 ? 1 - pomodoro.secondsLeft / totalDuration : 0;

  const radius = 92;
  const circumference = 2 * Math.PI * radius;
  const strokeOffset = circumference * (1 - Math.max(0, Math.min(1, progressRatio)));

  const linkedTask = tasks.find((t) => t.id === pomodoro.linkedTaskId) || null;
  const cluster = useMemo(() => detectDeadlineCluster(deadlines), [deadlines]);
  const urgentDeadlines = useMemo(
    () =>
      deadlines
        .filter((d) => !d.completed)
        .sort((a, b) => a.dueDate.localeCompare(b.dueDate))
        .slice(0, 4),
    [deadlines]
  );

  function handleAddTaskSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!newTaskTitle.trim()) return;
    onAddTask(newTaskTitle.trim(), newTaskCourse.trim() || 'STUDY', newTaskEst);
    setNewTaskTitle('');
  }

  return (
    <div className={`ws-stack ${deepWorkFullscreen ? 'ws-deep-work-stage' : ''}`}>
      <div className="ws-page-header">
        <div>
          <p className="ws-kicker">Focus Workstation</p>
          <h1 className="ws-page-title">
            {deepWorkFullscreen ? 'Deep Work Fullscreen' : 'Pomodoro & Deep Work'}
          </h1>
        </div>
        <div className="ws-header-actions">
          <button
            type="button"
            className="ws-btn ws-btn-secondary"
            onClick={onToggleFullscreen}
          >
            {deepWorkFullscreen ? <Minimize2 size={16} /> : <Maximize2 size={16} />}
            <span>
              {deepWorkFullscreen
                ? 'Exit Fullscreen'
                : 'Distraction-Free Fullscreen'}
            </span>
          </button>
        </div>
      </div>

      <div className={deepWorkFullscreen ? 'ws-deep-work-center' : 'ws-focus-grid'}>
        {/* Main Pomodoro Card */}
        <section className="ws-card ws-timer-card" aria-label="Pomodoro Timer">
          <div className="ws-segmented">
            <button
              type="button"
              className={`ws-seg-btn ${pomodoro.mode === 'focus' ? 'is-active' : ''}`}
              onClick={() => onSwitchMode('focus')}
            >
              Focus Session
            </button>
            <button
              type="button"
              className={`ws-seg-btn ${pomodoro.mode === 'break' ? 'is-active' : ''}`}
              onClick={() => onSwitchMode('break')}
            >
              Break
            </button>
          </div>

          <div className="ws-timer-ring-wrap">
            <svg width="216" height="216" viewBox="0 0 216 216">
              <circle
                cx="108"
                cy="108"
                r={radius}
                fill="none"
                stroke="var(--ws-border)"
                strokeWidth="8"
              />
              <circle
                cx="108"
                cy="108"
                r={radius}
                fill="none"
                stroke="var(--ws-accent)"
                strokeWidth="8"
                strokeLinecap="round"
                strokeDasharray={circumference}
                strokeDashoffset={strokeOffset}
                transform="rotate(-90 108 108)"
              />
            </svg>
            <div className="ws-timer-center">
              <span className="ws-timer-digits tabular-nums">
                {formatClock(pomodoro.secondsLeft)}
              </span>
              <span className="ws-muted-xs">
                {pomodoro.mode === 'focus' ? 'Deep Focus' : 'Recovery Break'}
              </span>
            </div>
          </div>

          {linkedTask && (
            <div className="ws-linked-task-bar">
              <span className="ws-label-sm">Active Task:</span>
              <span className="ws-linked-task-title">{linkedTask.title}</span>
            </div>
          )}

          <div className="ws-timer-controls">
            <button
              type="button"
              className="ws-btn ws-btn-primary ws-btn-lg"
              onClick={onToggleTimer}
            >
              {pomodoro.running ? <Pause size={18} /> : <Play size={18} />}
              <span>{pomodoro.running ? 'Pause' : 'Start Focus'}</span>
            </button>
            <button
              type="button"
              className="ws-btn ws-btn-ghost"
              onClick={onResetTimer}
              aria-label="Reset timer"
            >
              <RotateCcw size={16} />
              <span>Reset</span>
            </button>
          </div>

          {/* Interval Presets */}
          <div className="ws-preset-row">
            <button
              type="button"
              className={`ws-chip ${pomodoro.preset === '25/5' ? 'is-active' : ''}`}
              onClick={() => {
                setCustomFocus(25);
                setCustomBreak(5);
                onSetPreset('25/5', 25, 5);
              }}
            >
              25 / 5 Classic
            </button>
            <button
              type="button"
              className={`ws-chip ${pomodoro.preset === '50/10' ? 'is-active' : ''}`}
              onClick={() => {
                setCustomFocus(50);
                setCustomBreak(10);
                onSetPreset('50/10', 50, 10);
              }}
            >
              50 / 10 Deep
            </button>
            <div className="ws-custom-interval">
              <label className="ws-muted-xs">
                Focus
                <input
                  type="number"
                  min={5}
                  max={120}
                  className="ws-input ws-input-xs tabular-nums"
                  value={customFocus}
                  onChange={(e) => {
                    const v = Math.max(5, Math.min(120, Number(e.target.value) || 25));
                    setCustomFocus(v);
                    onSetPreset('custom', v, customBreak);
                  }}
                />
              </label>
              <label className="ws-muted-xs">
                Break
                <input
                  type="number"
                  min={1}
                  max={30}
                  className="ws-input ws-input-xs tabular-nums"
                  value={customBreak}
                  onChange={(e) => {
                    const v = Math.max(1, Math.min(30, Number(e.target.value) || 5));
                    setCustomBreak(v);
                    onSetPreset('custom', customFocus, v);
                  }}
                />
              </label>
            </div>
          </div>
        </section>

        {/* Right Side Panels (Hidden in Distraction-Free Fullscreen) */}
        {!deepWorkFullscreen && (
          <div className="ws-stack">
            {/* Task-Linked Checklist */}
            <section className="ws-card" aria-label="Task-Linked Checklist">
              <div className="ws-card-header">
                <h2 className="ws-card-title">Task-Linked Checklist</h2>
                <span className="ws-muted-xs">Click a task to bind it to timer</span>
              </div>

              <form className="ws-inline-form-row" onSubmit={handleAddTaskSubmit}>
                <input
                  type="text"
                  className="ws-input"
                  placeholder="Add focus task..."
                  value={newTaskTitle}
                  onChange={(e) => setNewTaskTitle(e.target.value)}
                />
                <input
                  type="text"
                  className="ws-input ws-input-sm"
                  placeholder="Course"
                  value={newTaskCourse}
                  onChange={(e) => setNewTaskCourse(e.target.value)}
                />
                <input
                  type="number"
                  min={1}
                  max={10}
                  className="ws-input ws-input-xs tabular-nums"
                  title="Estimated Pomodoros"
                  value={newTaskEst}
                  onChange={(e) => setNewTaskEst(Math.max(1, Number(e.target.value) || 1))}
                />
                <button type="submit" className="ws-btn ws-btn-primary ws-btn-sm">
                  <Plus size={14} />
                  <span>Add</span>
                </button>
              </form>

              <div className="ws-task-list">
                {tasks.map((task) => {
                  const isLinked = pomodoro.linkedTaskId === task.id;
                  return (
                    <div
                      key={task.id}
                      className={`ws-task-row ${isLinked ? 'is-linked' : ''} ${
                        task.done ? 'is-done' : ''
                      }`}
                    >
                      <button
                        type="button"
                        className="ws-check-btn"
                        aria-label={`Toggle ${task.title}`}
                        onClick={() => onToggleTaskDone(task.id)}
                      >
                        {task.done ? <CheckCircle2 size={18} /> : <Circle size={18} />}
                      </button>
                      <button
                        type="button"
                        className="ws-task-select-btn"
                        onClick={() => onLinkTask(isLinked ? null : task.id)}
                      >
                        <span className="ws-deadline-title">{task.title}</span>
                        <span className="ws-muted-xs tabular-nums">
                          {task.courseCode} · {task.completedPomodoros}/{task.estimatedPomodoros} sprints
                        </span>
                      </button>
                      <button
                        type="button"
                        className="ws-icon-btn-sm"
                        aria-label={`Delete ${task.title}`}
                        onClick={() => onDeleteTask(task.id)}
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  );
                })}
              </div>
            </section>

            {/* Ambient Soundscape + Workload Radar */}
            <div className="ws-grid-2">
              <section className="ws-card" aria-label="Ambient Soundscape Mixer">
                <div className="ws-card-header">
                  <div className="ws-card-title-row">
                    <Volume2 size={16} />
                    <h2 className="ws-card-title">Ambient Mixer</h2>
                  </div>
                </div>
                <div className="ws-mixer-sliders">
                  {(
                    [
                      ['brownNoise', 'Brown Noise'],
                      ['softRain', 'Soft Rain'],
                      ['library', 'Library Ambience'],
                      ['lofi', 'Lo-Fi Warm Pad'],
                    ] as Array<[keyof AmbientVolumes, string]>
                  ).map(([key, label]) => (
                    <label key={key} className="ws-slider-row">
                      <div className="ws-slider-label-row">
                        <span>{label}</span>
                        <span className="tabular-nums ws-muted-xs">
                          {ambientVolumes[key]}%
                        </span>
                      </div>
                      <input
                        type="range"
                        min={0}
                        max={100}
                        value={ambientVolumes[key]}
                        onChange={(e) => onUpdateVolume(key, Number(e.target.value))}
                      />
                    </label>
                  ))}
                </div>
              </section>

              <section className="ws-card" aria-label="Workload Radar">
                <div className="ws-card-header">
                  <h2 className="ws-card-title">Workload Radar</h2>
                </div>
                {cluster.hasCluster && (
                  <div className="ws-alert-warning" role="alert">
                    <AlertTriangle size={15} />
                    <span>
                      {cluster.count} deadlines within 48h ({cluster.windowStart}).
                    </span>
                  </div>
                )}
                <div className="ws-deadline-list">
                  {urgentDeadlines.map((d) => {
                    const urgency = getDeadlineUrgency(d.dueDate);
                    return (
                      <div key={d.id} className="ws-radar-mini-row">
                        <div>
                          <p className="ws-deadline-title">{d.title}</p>
                          <p className="ws-muted-xs tabular-nums">
                            {d.courseCode} · {d.dueDate}
                          </p>
                        </div>
                        <span className={`ws-urgency-tag is-${urgency}`}>
                          {urgency === 'today'
                            ? 'Today'
                            : urgency === 'soon'
                            ? '< 3d'
                            : urgency === 'overdue'
                            ? 'Late'
                            : 'Soon'}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </section>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
