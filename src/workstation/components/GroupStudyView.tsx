import React, { useState } from 'react';
import {
  Check,
  CheckCircle2,
  Circle,
  Copy,
  Flame,
  Pause,
  Play,
  Plus,
  RotateCcw,
  Trash2,
  Users,
} from 'lucide-react';
import { useStudyRoomSync } from '../useStudyRoomSync';
import { formatClock } from './FocusView';
import { WorkstationSelect } from './WorkstationSelect';
import type { DailyActivity } from '../types';

interface GroupStudyViewProps {
  studentName: string;
  streakDays: number;
  activityLog: DailyActivity[];
}

export const GroupStudyView: React.FC<GroupStudyViewProps> = ({
  studentName,
  streakDays,
  activityLog,
}) => {
  const { room, roomCode, joinRoom, createNewRoom, updateRoom } =
    useStudyRoomSync(studentName);

  const [joinInput, setJoinInput] = useState('');
  const [copiedCode, setCopiedCode] = useState(false);
  const [newTaskTitle, setNewTaskTitle] = useState('');
  const [newTaskAssignee, setNewTaskAssignee] = useState(studentName);

  const totalWeekFocus = activityLog.reduce((s, d) => s + d.focusMinutes, 0);
  const totalWeekCards = activityLog.reduce((s, d) => s + d.flashcardsReviewed, 0);

  function handleCopyCode() {
    navigator.clipboard?.writeText(roomCode).catch(() => {});
    setCopiedCode(true);
    window.setTimeout(() => setCopiedCode(false), 1800);
  }

  function handleJoinSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!joinInput.trim()) return;
    joinRoom(joinInput);
    setJoinInput('');
  }

  function handleAddRoomTask(e: React.FormEvent) {
    e.preventDefault();
    if (!newTaskTitle.trim()) return;
    updateRoom((prev) => ({
      ...prev,
      tasks: [
        ...prev.tasks,
        {
          id: `rt-${Date.now()}`,
          title: newTaskTitle.trim(),
          assignee: newTaskAssignee || studentName,
          done: false,
        },
      ],
    }));
    setNewTaskTitle('');
  }

  return (
    <div className="ws-stack">
      <div className="ws-page-header">
        <div>
          <p className="ws-kicker">Group Study &amp; Utilities</p>
          <h1 className="ws-page-title">Live Study Room</h1>
        </div>

        <div className="ws-header-actions">
          <form className="ws-room-join-form" onSubmit={handleJoinSubmit}>
            <input
              type="text"
              className="ws-input ws-input-sm tabular-nums"
              placeholder="Room code (e.g. ISU-4829)"
              value={joinInput}
              onChange={(e) => setJoinInput(e.target.value)}
            />
            <button type="submit" className="ws-btn ws-btn-secondary ws-btn-sm">
              Join Room
            </button>
          </form>
          <button
            type="button"
            className="ws-btn ws-btn-primary ws-btn-sm"
            onClick={() => createNewRoom()}
          >
            <Plus size={14} />
            <span>New Room</span>
          </button>
        </div>
      </div>

      {/* Room Code & Synced Group Pomodoro Header */}
      <section className="ws-card ws-room-banner">
        <div>
          <span className="ws-label-sm">Shareable Room Code (Multi-Tab Synced)</span>
          <div className="ws-room-code-row">
            <span className="ws-room-code tabular-nums">{roomCode}</span>
            <button
              type="button"
              className="ws-btn ws-btn-ghost ws-btn-sm"
              onClick={handleCopyCode}
            >
              {copiedCode ? <Check size={14} /> : <Copy size={14} />}
              <span>{copiedCode ? 'Copied' : 'Copy Code'}</span>
            </button>
          </div>
          <div className="ws-member-row">
            <Users size={14} />
            <span>{room.members.join(' · ')}</span>
          </div>
        </div>

        {/* Synced Group Pomodoro */}
        <div className="ws-group-pomo-box">
          <span className="ws-label-sm">Synced Group Pomodoro</span>
          <div className="ws-group-pomo-row">
            <span className="ws-group-pomo-clock tabular-nums">
              {formatClock(room.timerSecondsLeft)}
            </span>
            <button
              type="button"
              className="ws-btn ws-btn-primary ws-btn-sm"
              onClick={() =>
                updateRoom((prev) => ({
                  ...prev,
                  timerRunning: !prev.timerRunning,
                }))
              }
            >
              {room.timerRunning ? <Pause size={14} /> : <Play size={14} />}
              <span>{room.timerRunning ? 'Pause' : 'Start'}</span>
            </button>
            <button
              type="button"
              className="ws-btn ws-btn-ghost ws-btn-sm"
              aria-label="Reset room timer"
              onClick={() =>
                updateRoom((prev) => ({
                  ...prev,
                  timerRunning: false,
                  timerSecondsLeft: prev.timerDurationSeconds,
                }))
              }
            >
              <RotateCcw size={14} />
            </button>
          </div>
          <div className="ws-quick-ai-row">
            {[25, 50].map((mins) => (
              <button
                key={mins}
                type="button"
                className={`ws-chip ${
                  room.timerDurationSeconds === mins * 60 ? 'is-active' : ''
                }`}
                onClick={() =>
                  updateRoom((prev) => ({
                    ...prev,
                    timerRunning: false,
                    timerDurationSeconds: mins * 60,
                    timerSecondsLeft: mins * 60,
                  }))
                }
              >
                {mins}m Sprint
              </button>
            ))}
          </div>
        </div>
      </section>

      <div className="ws-grid-2">
        {/* Shared Collaborative Scratchpad */}
        <section className="ws-card ws-stack-sm" aria-label="Shared Scratchpad">
          <div className="ws-card-header">
            <h2 className="ws-card-title">Shared Collaborative Scratchpad</h2>
            <span className="ws-muted-xs">Live synced by room code</span>
          </div>
          <textarea
            className="ws-markdown-editor ws-scratchpad"
            value={room.scratchpad}
            onChange={(e) =>
              updateRoom((prev) => ({ ...prev, scratchpad: e.target.value }))
            }
            placeholder="Share lecture formulas, group outlines, or quiz review bullets..."
          />
        </section>

        {/* Assignable Group Task Checklist */}
        <section className="ws-card ws-stack-sm" aria-label="Group Task Checklist">
          <div className="ws-card-header">
            <h2 className="ws-card-title">Assignable Group Tasks</h2>
            <span className="ws-muted-xs tabular-nums">
              {room.tasks.filter((t) => t.done).length}/{room.tasks.length} done
            </span>
          </div>

          <form className="ws-inline-form-row" onSubmit={handleAddRoomTask}>
            <input
              type="text"
              className="ws-input"
              placeholder="Assign a group task..."
              value={newTaskTitle}
              onChange={(e) => setNewTaskTitle(e.target.value)}
            />
            <WorkstationSelect
              className="ws-input-sm"
              value={newTaskAssignee}
              ariaLabel="Assign task to group member"
              onChange={(val) => setNewTaskAssignee(val)}
              options={room.members.map((m) => ({ value: m, label: m }))}
            />
            <button type="submit" className="ws-btn ws-btn-primary ws-btn-sm">
              <Plus size={14} />
              <span>Add</span>
            </button>
          </form>

          <div className="ws-task-list">
            {room.tasks.map((task) => (
              <div
                key={task.id}
                className={`ws-task-row ${task.done ? 'is-done' : ''}`}
              >
                <button
                  type="button"
                  className="ws-check-btn"
                  aria-label={`Toggle ${task.title}`}
                  onClick={() =>
                    updateRoom((prev) => ({
                      ...prev,
                      tasks: prev.tasks.map((t) =>
                        t.id === task.id ? { ...t, done: !t.done } : t
                      ),
                    }))
                  }
                >
                  {task.done ? <CheckCircle2 size={18} /> : <Circle size={18} />}
                </button>
                <div className="ws-deadline-info">
                  <p className="ws-deadline-title">{task.title}</p>
                  <p className="ws-muted-xs">Assigned to {task.assignee}</p>
                </div>
                <button
                  type="button"
                  className="ws-icon-btn-sm"
                  aria-label={`Delete ${task.title}`}
                  onClick={() =>
                    updateRoom((prev) => ({
                      ...prev,
                      tasks: prev.tasks.filter((t) => t.id !== task.id),
                    }))
                  }
                >
                  <Trash2 size={14} />
                </button>
              </div>
            ))}
          </div>
        </section>
      </div>

      {/* Study Streaks & Resource Dock Utility Footer Card */}
      <section className="ws-card ws-streak-summary-bar">
        <div className="ws-card-title-row">
          <Flame size={18} />
          <div>
            <h3 className="ws-card-title">Study Streak &amp; Quick Access</h3>
            <p className="ws-muted-xs tabular-nums">
              {streakDays}-day streak · {totalWeekFocus} focus minutes &amp;{' '}
              {totalWeekCards} flashcards reviewed over the past 7 days. Use the Quick Access bar in the left sidebar to pin or reorder your daily links.
            </p>
          </div>
        </div>
      </section>
    </div>
  );
};
