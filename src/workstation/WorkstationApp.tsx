import React, { useCallback, useEffect, useState } from 'react';
import {
  BookOpen,
  ChevronLeft,
  ChevronRight,
  GraduationCap,
  LayoutDashboard,
  LogOut,
  Timer,
  Users,
  X,
} from 'lucide-react';
import { ambientAudioEngine } from './audioEngine';
import { AcademicsView } from './components/AcademicsView';
import { DashboardView } from './components/DashboardView';
import { FocusView } from './components/FocusView';
import { GroupStudyView } from './components/GroupStudyView';
import { ResourceDock } from './components/ResourceDock';
import { StudyAiSuiteView } from './components/StudyAiSuiteView';
import { TopUtilityBar } from './components/TopUtilityBar';
import { getTodayIso, loadWorkstationData, saveWorkstationData } from './store';
import type {
  AmbientVolumes,
  CitationItem,
  CourseItem,
  DeadlineItem,
  DockShortcut,
  NavTabId,
  NoteItem,
  PomodoroState,
  StudentSession,
  StudySet,
  ThemeId,
  TranscriptRecord,
  WorkstationData,
} from './types';

interface WorkstationAppProps {
  student: StudentSession;
  onLogout: () => void;
}

const NAV_ITEMS: Array<{
  id: NavTabId;
  label: string;
  icon: React.ReactNode;
}> = [
  { id: 'dashboard', label: 'Dashboard', icon: <LayoutDashboard size={18} /> },
  { id: 'study', label: 'Study & AI Suite', icon: <BookOpen size={18} /> },
  { id: 'focus', label: 'Focus Workstation', icon: <Timer size={18} /> },
  { id: 'academics', label: 'Academics & Grades', icon: <GraduationCap size={18} /> },
  { id: 'group', label: 'Group Study & Utilities', icon: <Users size={18} /> },
];

export const WorkstationApp: React.FC<WorkstationAppProps> = ({
  student,
  onLogout,
}) => {
  const [data, setData] = useState<WorkstationData>(() => loadWorkstationData());
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [deepWorkFullscreen, setDeepWorkFullscreen] = useState(false);

  const [pomodoro, setPomodoro] = useState<PomodoroState>({
    mode: 'focus',
    preset: '25/5',
    focusMinutes: 25,
    breakMinutes: 5,
    secondsLeft: 25 * 60,
    running: false,
    linkedTaskId: null,
  });

  // Persist workstation data to localStorage
  useEffect(() => {
    saveWorkstationData(data);
  }, [data]);

  // Sync Web Audio API Ambient Soundscape Mixer
  useEffect(() => {
    ambientAudioEngine.updateVolumes(data.ambientVolumes);
  }, [data.ambientVolumes]);

  useEffect(() => {
    return () => {
      ambientAudioEngine.stopAll();
    };
  }, []);

  // Escape key exits Deep Work Fullscreen or Mobile Sidebar
  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') {
        if (deepWorkFullscreen) setDeepWorkFullscreen(false);
        if (mobileNavOpen) setMobileNavOpen(false);
      }
    }
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [deepWorkFullscreen, mobileNavOpen]);

  const recordActivity = useCallback(
    (delta: { focusMinutes?: number; flashcardsReviewed?: number; tasksCompleted?: number }) => {
      const today = getTodayIso();
      setData((prev) => {
        const exists = prev.activityLog.some((d) => d.date === today);
        const nextLog = exists
          ? prev.activityLog.map((d) =>
              d.date === today
                ? {
                    ...d,
                    focusMinutes: d.focusMinutes + (delta.focusMinutes || 0),
                    flashcardsReviewed:
                      d.flashcardsReviewed + (delta.flashcardsReviewed || 0),
                    tasksCompleted: Math.max(
                      0,
                      d.tasksCompleted + (delta.tasksCompleted || 0)
                    ),
                  }
                : d
            )
          : [
              ...prev.activityLog.slice(-6),
              {
                date: today,
                focusMinutes: delta.focusMinutes || 0,
                flashcardsReviewed: delta.flashcardsReviewed || 0,
                tasksCompleted: Math.max(0, delta.tasksCompleted || 0),
              },
            ];
        return { ...prev, activityLog: nextLog };
      });
    },
    []
  );

  // Persistent Pomodoro countdown across all tabs
  useEffect(() => {
    if (!pomodoro.running) return;
    const interval = window.setInterval(() => {
      setPomodoro((prev) => {
        if (!prev.running) return prev;
        if (prev.secondsLeft <= 1) {
          if (prev.mode === 'focus') {
            recordActivity({ focusMinutes: prev.focusMinutes });
            if (prev.linkedTaskId) {
              const targetId = prev.linkedTaskId;
              setData((d) => ({
                ...d,
                focusTasks: d.focusTasks.map((t) =>
                  t.id === targetId
                    ? { ...t, completedPomodoros: t.completedPomodoros + 1 }
                    : t
                ),
              }));
            }
            return {
              ...prev,
              mode: 'break',
              running: false,
              secondsLeft: prev.breakMinutes * 60,
            };
          }
          return {
            ...prev,
            mode: 'focus',
            running: false,
            secondsLeft: prev.focusMinutes * 60,
          };
        }
        return { ...prev, secondsLeft: prev.secondsLeft - 1 };
      });
    }, 1000);
    return () => window.clearInterval(interval);
  }, [pomodoro.running, recordActivity]);

  const setActiveTab = (tab: NavTabId) => {
    setData((prev) => ({ ...prev, activeTab: tab }));
    setMobileNavOpen(false);
    if (tab !== 'focus' && deepWorkFullscreen) {
      setDeepWorkFullscreen(false);
    }
  };

  const setTheme = (theme: ThemeId) => {
    setData((prev) => ({ ...prev, theme }));
  };

  const handleUpdateVolume = (key: keyof AmbientVolumes, val: number) => {
    setData((prev) => ({
      ...prev,
      ambientVolumes: { ...prev.ambientVolumes, [key]: val },
    }));
  };

  const handleMuteAllAmbient = () => {
    setData((prev) => ({
      ...prev,
      ambientVolumes: { brownNoise: 0, softRain: 0, library: 0, lofi: 0 },
    }));
  };

  const handleLogoutClick = () => {
    ambientAudioEngine.stopAll();
    onLogout();
  };

  // Notes handlers
  const handleCreateNote = (
    title = 'Untitled Note',
    subject = 'General',
    content = '',
    sourceFileName?: string
  ): string => {
    const id = `note-${Date.now()}`;
    const newNote: NoteItem = {
      id,
      title,
      subject,
      content,
      updatedAt: new Date().toISOString(),
      sourceFileName,
    };
    setData((prev) => ({
      ...prev,
      notes: [newNote, ...prev.notes],
      activeNoteId: id,
    }));
    return id;
  };

  const handleUpdateNote = (noteId: string, patch: Partial<NoteItem>) => {
    setData((prev) => ({
      ...prev,
      notes: prev.notes.map((n) =>
        n.id === noteId
          ? { ...n, ...patch, updatedAt: new Date().toISOString() }
          : n
      ),
    }));
  };

  const handleDeleteNote = (noteId: string) => {
    setData((prev) => {
      const remaining = prev.notes.filter((n) => n.id !== noteId);
      return {
        ...prev,
        notes: remaining,
        activeNoteId:
          prev.activeNoteId === noteId
            ? remaining[0]?.id || ''
            : prev.activeNoteId,
      };
    });
  };

  const handleSaveStudySet = (noteId: string, studySet: StudySet) => {
    setData((prev) => ({
      ...prev,
      studySets: { ...prev.studySets, [noteId]: studySet },
    }));
  };

  const handleRateFlashcard = (
    noteId: string,
    cardId: string,
    difficulty: 'hard' | 'good' | 'easy'
  ) => {
    setData((prev) => {
      const existing = prev.studySets[noteId];
      if (!existing) return prev;
      return {
        ...prev,
        studySets: {
          ...prev.studySets,
          [noteId]: {
            ...existing,
            flashcards: existing.flashcards.map((c) =>
              c.id === cardId
                ? {
                    ...c,
                    difficulty,
                    reviewCount: c.reviewCount + 1,
                    lastReviewed: new Date().toISOString(),
                  }
                : c
            ),
          },
        },
      };
    });
    recordActivity({ flashcardsReviewed: 1 });
  };

  const handleSaveTranscript = (record: TranscriptRecord) => {
    setData((prev) => ({
      ...prev,
      transcripts: [record, ...prev.transcripts],
    }));
  };

  // Deadlines handlers
  const handleToggleDeadline = (id: string) => {
    let wasCompleted = false;
    setData((prev) => {
      const target = prev.deadlines.find((d) => d.id === id);
      wasCompleted = Boolean(target?.completed);
      return {
        ...prev,
        deadlines: prev.deadlines.map((d) =>
          d.id === id ? { ...d, completed: !d.completed } : d
        ),
      };
    });
    recordActivity({ tasksCompleted: wasCompleted ? -1 : 1 });
  };

  const handleAddDeadline = (item: Omit<DeadlineItem, 'id' | 'completed'>) => {
    setData((prev) => ({
      ...prev,
      deadlines: [
        ...prev.deadlines,
        { ...item, id: `dl-${Date.now()}`, completed: false },
      ],
    }));
  };

  const handleImportDeadlines = (
    items: Array<Omit<DeadlineItem, 'id' | 'completed'>>
  ) => {
    const stamped = items.map((item, i) => ({
      ...item,
      id: `dl-sy-${Date.now()}-${i}`,
      completed: false,
    }));
    setData((prev) => ({
      ...prev,
      deadlines: [...prev.deadlines, ...stamped],
    }));
  };

  const handleDeleteDeadline = (id: string) => {
    setData((prev) => ({
      ...prev,
      deadlines: prev.deadlines.filter((d) => d.id !== id),
    }));
  };

  // Courses & Citations handlers
  const handleAddCourse = (course: Omit<CourseItem, 'id'>): string => {
    const id = `course-${Date.now()}`;
    setData((prev) => ({
      ...prev,
      courses: [...prev.courses, { ...course, id }],
    }));
    return id;
  };

  const handleUpdateCourse = (courseId: string, patch: Partial<CourseItem>) => {
    setData((prev) => ({
      ...prev,
      courses: prev.courses.map((c) =>
        c.id === courseId ? { ...c, ...patch } : c
      ),
    }));
  };

  const handleDeleteCourse = (courseId: string) => {
    setData((prev) => ({
      ...prev,
      courses: prev.courses.filter((c) => c.id !== courseId),
    }));
  };

  const handleSaveCitation = (citation: CitationItem) => {
    setData((prev) => ({
      ...prev,
      citations: [citation, ...prev.citations],
    }));
  };

  const handleDeleteCitation = (id: string) => {
    setData((prev) => ({
      ...prev,
      citations: prev.citations.filter((c) => c.id !== id),
    }));
  };

  // Focus Tasks handlers
  const handleAddFocusTask = (
    title: string,
    courseCode: string,
    estimatedPomodoros: number
  ) => {
    setData((prev) => ({
      ...prev,
      focusTasks: [
        ...prev.focusTasks,
        {
          id: `ft-${Date.now()}`,
          title,
          courseCode,
          estimatedPomodoros,
          completedPomodoros: 0,
          done: false,
        },
      ],
    }));
  };

  const handleToggleFocusTask = (taskId: string) => {
    let wasDone = false;
    setData((prev) => {
      const target = prev.focusTasks.find((t) => t.id === taskId);
      wasDone = Boolean(target?.done);
      return {
        ...prev,
        focusTasks: prev.focusTasks.map((t) =>
          t.id === taskId ? { ...t, done: !t.done } : t
        ),
      };
    });
    recordActivity({ tasksCompleted: wasDone ? -1 : 1 });
  };

  const handleDeleteFocusTask = (taskId: string) => {
    setData((prev) => ({
      ...prev,
      focusTasks: prev.focusTasks.filter((t) => t.id !== taskId),
    }));
    setPomodoro((p) =>
      p.linkedTaskId === taskId ? { ...p, linkedTaskId: null } : p
    );
  };

  // Dock handlers
  const handleAddDockShortcut = (item: Omit<DockShortcut, 'id'>) => {
    setData((prev) => ({
      ...prev,
      dockShortcuts: [
        ...prev.dockShortcuts,
        { ...item, id: `dock-${Date.now()}` },
      ],
    }));
  };

  const handleRemoveDockShortcut = (id: string) => {
    setData((prev) => ({
      ...prev,
      dockShortcuts: prev.dockShortcuts.filter((d) => d.id !== id),
    }));
  };

  const handleMoveDockShortcut = (id: string, direction: -1 | 1) => {
    setData((prev) => {
      const idx = prev.dockShortcuts.findIndex((d) => d.id === id);
      const nextIdx = idx + direction;
      if (idx < 0 || nextIdx < 0 || nextIdx >= prev.dockShortcuts.length) {
        return prev;
      }
      const copy = [...prev.dockShortcuts];
      const [moved] = copy.splice(idx, 1);
      copy.splice(nextIdx, 0, moved);
      return { ...prev, dockShortcuts: copy };
    });
  };

  const renderSidebarContent = (isMobile = false) => (
    <>
      <div className="ws-sidebar-brand">
        <div className="ws-brand-left">
          <div className="ws-brand-mark">
            <img
              src="/assets/aistudio/images_cfb00dab.png"
              alt="Isabela State University Official Seal"
              referrerPolicy="no-referrer"
            />
          </div>
          {(!data.sidebarCollapsed || isMobile) && (
            <div className="ws-brand-titles">
              <span className="ws-brand-kicker">ISU</span>
              <span className="ws-brand-name">WORKSTATION</span>
            </div>
          )}
        </div>

        {isMobile ? (
          <button
            type="button"
            className="ws-icon-btn-sm"
            aria-label="Close navigation menu"
            onClick={() => setMobileNavOpen(false)}
          >
            <X size={18} />
          </button>
        ) : (
          <button
            type="button"
            className="ws-icon-btn-sm ws-sidebar-toggle-btn"
            aria-label={
              data.sidebarCollapsed ? 'Expand sidebar' : 'Collapse sidebar'
            }
            onClick={() =>
              setData((prev) => ({
                ...prev,
                sidebarCollapsed: !prev.sidebarCollapsed,
              }))
            }
          >
            {data.sidebarCollapsed ? (
              <ChevronRight size={16} />
            ) : (
              <ChevronLeft size={16} />
            )}
          </button>
        )}
      </div>

      <nav className="ws-sidebar-nav" aria-label="Workstation navigation">
        {NAV_ITEMS.map((item) => {
          const active = data.activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              className={`ws-nav-btn ${active ? 'is-active' : ''}`}
              aria-current={active ? 'page' : undefined}
              title={item.label}
              onClick={() => setActiveTab(item.id)}
            >
              {item.icon}
              {(!data.sidebarCollapsed || isMobile) && (
                <span className="ws-nav-label">{item.label}</span>
              )}
            </button>
          );
        })}
      </nav>

      <ResourceDock
        shortcuts={data.dockShortcuts}
        collapsed={data.sidebarCollapsed && !isMobile}
        onAddShortcut={handleAddDockShortcut}
        onRemoveShortcut={handleRemoveDockShortcut}
        onMoveShortcut={handleMoveDockShortcut}
        onOpenCalculator={() => setActiveTab('academics')}
      />

      <div className="ws-sidebar-footer">
        <button
          type="button"
          className="ws-logout-btn"
          title="Log Out"
          onClick={handleLogoutClick}
        >
          <LogOut size={17} />
          {(!data.sidebarCollapsed || isMobile) && <span>Log Out</span>}
        </button>
      </div>
    </>
  );

  return (
    <div
      className={`ws-root ${deepWorkFullscreen ? 'is-fullscreen' : ''}`}
      data-ws-theme={data.theme}
    >
      {/* Persistent Collapsible Left Sidebar */}
      {!deepWorkFullscreen && (
        <aside
          className={`ws-sidebar ws-sidebar-desktop ${
            data.sidebarCollapsed ? 'is-collapsed' : ''
          }`}
          aria-label="Primary Sidebar"
        >
          {renderSidebarContent(false)}
        </aside>
      )}

      {/* Mobile Slide-Over Drawer */}
      {mobileNavOpen && !deepWorkFullscreen && (
        <div className="ws-mobile-drawer">
          <div
            className="ws-mobile-backdrop"
            onClick={() => setMobileNavOpen(false)}
            aria-hidden="true"
          />
          <aside className="ws-sidebar ws-sidebar-mobile">
            {renderSidebarContent(true)}
          </aside>
        </div>
      )}

      {/* Main Column */}
      <div className="ws-main-column">
        {!deepWorkFullscreen && (
          <TopUtilityBar
            student={student}
            activeTab={data.activeTab}
            theme={data.theme}
            pomodoro={pomodoro}
            ambientVolumes={data.ambientVolumes}
            onOpenMobileSidebar={() => setMobileNavOpen(true)}
            onChangeTheme={setTheme}
            onToggleTimer={() =>
              setPomodoro((p) => ({ ...p, running: !p.running }))
            }
            onOpenFocusTab={() => setActiveTab('focus')}
            onUpdateVolume={handleUpdateVolume}
            onMuteAllAmbient={handleMuteAllAmbient}
          />
        )}

        <main className="ws-content-scroll">
          <div className="ws-content-inner">
            {data.activeTab === 'dashboard' && (
              <DashboardView
                studentName={student.firstName}
                deadlines={data.deadlines}
                notes={data.notes}
                courses={data.courses}
                activityLog={data.activityLog}
                streakDays={data.streakDays}
                onToggleDeadline={handleToggleDeadline}
                onAddDeadline={handleAddDeadline}
                onDeleteDeadline={handleDeleteDeadline}
                onJumpToTab={setActiveTab}
                onOpenNote={(noteId) => {
                  setData((prev) => ({
                    ...prev,
                    activeNoteId: noteId,
                    activeTab: 'study',
                  }));
                }}
                onStartQuickFocus={() => {
                  setActiveTab('focus');
                  setPomodoro((p) => ({ ...p, running: true }));
                }}
              />
            )}

            {data.activeTab === 'study' && (
              <StudyAiSuiteView
                notes={data.notes}
                activeNoteId={data.activeNoteId}
                studySets={data.studySets}
                transcripts={data.transcripts}
                onSelectNote={(noteId) =>
                  setData((prev) => ({ ...prev, activeNoteId: noteId }))
                }
                onCreateNote={handleCreateNote}
                onUpdateNote={handleUpdateNote}
                onDeleteNote={handleDeleteNote}
                onSaveStudySet={handleSaveStudySet}
                onRateFlashcard={handleRateFlashcard}
                onSaveTranscript={handleSaveTranscript}
              />
            )}

            {data.activeTab === 'focus' && (
              <FocusView
                pomodoro={pomodoro}
                tasks={data.focusTasks}
                deadlines={data.deadlines}
                ambientVolumes={data.ambientVolumes}
                deepWorkFullscreen={deepWorkFullscreen}
                onToggleFullscreen={() => setDeepWorkFullscreen((f) => !f)}
                onToggleTimer={() =>
                  setPomodoro((p) => ({ ...p, running: !p.running }))
                }
                onResetTimer={() =>
                  setPomodoro((p) => ({
                    ...p,
                    running: false,
                    secondsLeft:
                      (p.mode === 'focus' ? p.focusMinutes : p.breakMinutes) *
                      60,
                  }))
                }
                onSwitchMode={(mode) =>
                  setPomodoro((p) => ({
                    ...p,
                    mode,
                    running: false,
                    secondsLeft:
                      (mode === 'focus' ? p.focusMinutes : p.breakMinutes) * 60,
                  }))
                }
                onSetPreset={(preset, focusMinutes, breakMinutes) =>
                  setPomodoro((p) => ({
                    ...p,
                    preset,
                    focusMinutes,
                    breakMinutes,
                    running: false,
                    secondsLeft:
                      (p.mode === 'focus' ? focusMinutes : breakMinutes) * 60,
                  }))
                }
                onLinkTask={(linkedTaskId) =>
                  setPomodoro((p) => ({ ...p, linkedTaskId }))
                }
                onAddTask={handleAddFocusTask}
                onToggleTaskDone={handleToggleFocusTask}
                onDeleteTask={handleDeleteFocusTask}
                onUpdateVolume={handleUpdateVolume}
              />
            )}

            {data.activeTab === 'academics' && (
              <AcademicsView
                courses={data.courses}
                citations={data.citations}
                onAddCourse={handleAddCourse}
                onUpdateCourse={handleUpdateCourse}
                onDeleteCourse={handleDeleteCourse}
                onImportDeadlines={handleImportDeadlines}
                onSaveCitation={handleSaveCitation}
                onDeleteCitation={handleDeleteCitation}
              />
            )}

            {data.activeTab === 'group' && (
              <GroupStudyView
                studentName={student.fullName}
                streakDays={data.streakDays}
                activityLog={data.activityLog}
              />
            )}
          </div>
        </main>
      </div>
    </div>
  );
};
