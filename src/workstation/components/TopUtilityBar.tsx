import React, { useEffect, useRef, useState } from 'react';
import {
  Menu,
  Palette,
  Pause,
  Play,
  Sliders,
  Timer,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { formatClock } from './FocusView';
import type {
  AmbientVolumes,
  NavTabId,
  PomodoroState,
  StudentSession,
  ThemeId,
} from '../types';

interface TopUtilityBarProps {
  student: StudentSession;
  activeTab: NavTabId;
  theme: ThemeId;
  pomodoro: PomodoroState;
  ambientVolumes: AmbientVolumes;
  onOpenMobileSidebar: () => void;
  onChangeTheme: (theme: ThemeId) => void;
  onToggleTimer: () => void;
  onOpenFocusTab: () => void;
  onUpdateVolume: (key: keyof AmbientVolumes, val: number) => void;
  onMuteAllAmbient: () => void;
}

const TAB_TITLES: Record<NavTabId, string> = {
  dashboard: 'Dashboard',
  study: 'Study & AI Suite',
  focus: 'Focus Workstation',
  academics: 'Academics & Grades',
  group: 'Group Study & Utilities',
};

const THEME_OPTIONS: Array<{ id: ThemeId; label: string; desc: string }> = [
  {
    id: 'midnight-glass',
    label: 'Midnight Glass',
    desc: 'Dark frosted glass over live waves',
  },
  {
    id: 'retro-monochrome',
    label: 'Retro Handheld Monochrome',
    desc: 'OLED charcoal & silver contrast',
  },
  {
    id: 'minimalist-paper',
    label: 'Minimalist Paper',
    desc: 'Warm alabaster editorial studio',
  },
];

export const TopUtilityBar: React.FC<TopUtilityBarProps> = ({
  student,
  activeTab,
  theme,
  pomodoro,
  ambientVolumes,
  onOpenMobileSidebar,
  onChangeTheme,
  onToggleTimer,
  onOpenFocusTab,
  onUpdateVolume,
  onMuteAllAmbient,
}) => {
  const [openPopover, setOpenPopover] = useState<'mixer' | 'theme' | null>(null);
  const [avatarImgFailed, setAvatarImgFailed] = useState(false);
  const topbarRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    setAvatarImgFailed(false);
  }, [student.photoURL]);

  useEffect(() => {
    function handleOutsideClick(e: MouseEvent) {
      if (topbarRef.current && !topbarRef.current.contains(e.target as Node)) {
        setOpenPopover(null);
      }
    }
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') {
        setOpenPopover(null);
      }
    }
    document.addEventListener('mousedown', handleOutsideClick);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleOutsideClick);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, []);

  const anyAudioActive =
    ambientVolumes.brownNoise > 0 ||
    ambientVolumes.softRain > 0 ||
    ambientVolumes.library > 0 ||
    ambientVolumes.lofi > 0;

  const initials = student.fullName
    .split(' ')
    .map((p) => p[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  return (
    <header ref={topbarRef} className="ws-topbar-shell">
      <div className="ws-topbar">
        <div className="ws-topbar-left">
          <button
            type="button"
            className="ws-mobile-menu-btn"
            aria-label="Open navigation menu"
            onClick={onOpenMobileSidebar}
          >
            <Menu size={18} />
          </button>
          <span className="ws-topbar-title">{TAB_TITLES[activeTab]}</span>
        </div>

        <div className="ws-topbar-right">
          {/* Persistent Mini Pomodoro Countdown */}
          <div className="ws-mini-pomo">
            <button
              type="button"
              className="ws-mini-pomo-time tabular-nums"
              onClick={onOpenFocusTab}
              title="Open Focus Workstation"
            >
              <Timer size={14} />
              <span>{formatClock(pomodoro.secondsLeft)}</span>
            </button>
            <button
              type="button"
              className="ws-mini-pomo-toggle"
              aria-label={pomodoro.running ? 'Pause Pomodoro' : 'Start Pomodoro'}
              onClick={onToggleTimer}
            >
              {pomodoro.running ? <Pause size={13} /> : <Play size={13} />}
            </button>
          </div>

          {/* Ambient Soundscape Mixer Popover */}
          <div className="ws-popover-anchor">
            <button
              type="button"
              className={`ws-util-btn ${anyAudioActive ? 'is-active' : ''}`}
              aria-expanded={openPopover === 'mixer'}
              aria-label="Ambient Soundscape Mixer"
              onClick={() =>
                setOpenPopover((prev) => (prev === 'mixer' ? null : 'mixer'))
              }
            >
              {anyAudioActive ? <Volume2 size={15} /> : <Sliders size={15} />}
              <span className="ws-util-label">Soundscape</span>
            </button>

            {openPopover === 'mixer' && (
              <div
                className="ws-popover-panel"
                role="dialog"
                aria-label="Ambient Soundscape Mixer"
              >
                <div className="ws-popover-header">
                  <strong>Ambient Soundscape Mixer</strong>
                  <button
                    type="button"
                    className="ws-link-btn"
                    onClick={onMuteAllAmbient}
                  >
                    <VolumeX size={13} />
                    <span>Mute All</span>
                  </button>
                </div>
                <div className="ws-mixer-sliders">
                  {(
                    [
                      ['brownNoise', 'Brown Noise'],
                      ['softRain', 'Soft Rain'],
                      ['library', 'Library Ambience'],
                      ['lofi', 'Lo-Fi'],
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
                        onChange={(e) =>
                          onUpdateVolume(key, Number(e.target.value))
                        }
                      />
                    </label>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Theme Switcher Popover */}
          <div className="ws-popover-anchor">
            <button
              type="button"
              className="ws-util-btn"
              aria-expanded={openPopover === 'theme'}
              aria-label="Switch workstation theme"
              onClick={() =>
                setOpenPopover((prev) => (prev === 'theme' ? null : 'theme'))
              }
            >
              <Palette size={15} />
              <span className="ws-util-label">Theme</span>
            </button>

            {openPopover === 'theme' && (
              <div
                className="ws-popover-panel"
                role="dialog"
                aria-label="Theme Switcher"
              >
                <div className="ws-popover-header">
                  <strong>Workstation Theme</strong>
                </div>
                <div className="ws-theme-list">
                  {THEME_OPTIONS.map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      className={`ws-theme-option ${theme === opt.id ? 'is-selected' : ''}`}
                      onClick={() => {
                        onChangeTheme(opt.id);
                        setOpenPopover(null);
                      }}
                    >
                      <span className="ws-theme-name">{opt.label}</span>
                      <span className="ws-muted-xs">{opt.desc}</span>
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Student Profile Chip */}
          <div
            className="ws-profile-chip"
            title={`${student.fullName} · ${student.email}`}
          >
            <div className="ws-avatar">
              {student.photoURL && !avatarImgFailed ? (
                <img
                  src={student.photoURL}
                  alt={student.fullName}
                  referrerPolicy="no-referrer"
                  onError={() => setAvatarImgFailed(true)}
                  style={{
                    width: '100%',
                    height: '100%',
                    objectFit: 'cover',
                    borderRadius: '9999px',
                  }}
                />
              ) : (
                initials
              )}
            </div>
            <div className="ws-profile-text">
              <span className="ws-profile-name">{student.firstName}</span>
              <span className="ws-profile-id tabular-nums">
                {student.studentNumber}
              </span>
            </div>
          </div>
        </div>
      </div>
    </header>
  );
};
