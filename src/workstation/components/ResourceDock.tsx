import React, { useState } from 'react';
import {
  BookOpen,
  Calculator,
  ChevronDown,
  ChevronUp,
  ExternalLink,
  FileText,
  Globe,
  HardDrive,
  Link2,
  Plus,
  Settings2,
  X,
} from 'lucide-react';
import { sanitizeExternalUrl } from '../store';
import type { DockShortcut } from '../types';
import { WorkstationSelect } from './WorkstationSelect';

interface ResourceDockProps {
  shortcuts: DockShortcut[];
  collapsed?: boolean;
  onAddShortcut: (item: Omit<DockShortcut, 'id'>) => void;
  onRemoveShortcut: (id: string) => void;
  onMoveShortcut: (id: string, direction: -1 | 1) => void;
  onOpenCalculator: () => void;
}

function renderDockIcon(icon: DockShortcut['icon']) {
  switch (icon) {
    case 'portal':
      return <Globe size={15} />;
    case 'drive':
      return <HardDrive size={15} />;
    case 'calc':
      return <Calculator size={15} />;
    case 'docs':
      return <FileText size={15} />;
    case 'library':
      return <BookOpen size={15} />;
    default:
      return <Link2 size={15} />;
  }
}

export const ResourceDock: React.FC<ResourceDockProps> = ({
  shortcuts,
  collapsed = false,
  onAddShortcut,
  onRemoveShortcut,
  onMoveShortcut,
  onOpenCalculator,
}) => {
  const [editing, setEditing] = useState(false);
  const [showAdd, setShowAdd] = useState(false);
  const [label, setLabel] = useState('');
  const [url, setUrl] = useState('');
  const [icon, setIcon] = useState<DockShortcut['icon']>('link');
  const [error, setError] = useState('');

  function handleAddSubmit(e: React.FormEvent) {
    e.preventDefault();
    const safeUrl = sanitizeExternalUrl(url);
    if (!label.trim() || !safeUrl) {
      setError('Enter a valid label and http/https URL.');
      return;
    }
    onAddShortcut({
      label: label.trim().slice(0, 24),
      url: safeUrl,
      icon,
      action: 'open-url',
    });
    setLabel('');
    setUrl('');
    setError('');
    setShowAdd(false);
  }

  return (
    <section
      className={`ws-sidebar-dock ${collapsed ? 'is-collapsed' : ''}`}
      aria-label="Quick-Access Resources"
    >
      <div className="ws-sidebar-dock-header">
        {!collapsed && <span className="ws-sidebar-dock-title">Quick Access</span>}
        <div className="ws-sidebar-dock-actions">
          <button
            type="button"
            className={`ws-dock-action-btn ${showAdd ? 'is-active' : ''}`}
            title="Add quick-access link"
            aria-label="Add quick-access link"
            aria-expanded={showAdd}
            onClick={() => setShowAdd((prev) => !prev)}
          >
            <Plus size={14} />
          </button>
          {!collapsed && (
            <button
              type="button"
              className={`ws-dock-action-btn ${editing ? 'is-active' : ''}`}
              title="Reorder or remove shortcuts"
              aria-label="Customize quick-access links"
              aria-pressed={editing}
              onClick={() => setEditing((prev) => !prev)}
            >
              <Settings2 size={14} />
            </button>
          )}
        </div>
      </div>

      {showAdd && (
        <form
          className={`ws-dock-add-popover ${collapsed ? 'is-flyout' : ''}`}
          onSubmit={handleAddSubmit}
        >
          <div className="ws-popover-header">
            <strong>Pin Quick-Access Link</strong>
            <button
              type="button"
              className="ws-icon-btn-sm"
              aria-label="Close"
              onClick={() => setShowAdd(false)}
            >
              <X size={14} />
            </button>
          </div>
          <input
            type="text"
            className="ws-input"
            placeholder="Label (e.g. ISU LMS)"
            value={label}
            onChange={(e) => setLabel(e.target.value)}
            required
          />
          <input
            type="text"
            className="ws-input"
            placeholder="https://..."
            value={url}
            onChange={(e) => setUrl(e.target.value)}
            required
          />
          <WorkstationSelect
            value={icon}
            ariaLabel="Shortcut icon"
            onChange={(val) => setIcon(val as DockShortcut['icon'])}
            options={[
              { value: 'link', label: 'Web Link' },
              { value: 'drive', label: 'Cloud Drive' },
              { value: 'docs', label: 'Documents' },
              { value: 'library', label: 'Library' },
              { value: 'calc', label: 'Calculator' },
              { value: 'portal', label: 'Campus Web' },
            ]}
          />
          {error && <p className="ws-error-text">{error}</p>}
          <button type="submit" className="ws-btn ws-btn-primary ws-btn-sm">
            Pin to Sidebar
          </button>
        </form>
      )}

      <div className="ws-sidebar-dock-list">
        {shortcuts.map((item, idx) => {
          const safeHref = sanitizeExternalUrl(item.url);
          const isInternalCalc =
            item.action === 'open-calc' || item.url === '#academics';
          return (
            <div key={item.id} className="ws-sidebar-dock-row">
              {isInternalCalc ? (
                <button
                  type="button"
                  className="ws-dock-item"
                  onClick={onOpenCalculator}
                  title={item.label}
                >
                  <span className="ws-dock-icon-circle" aria-hidden="true">
                    {renderDockIcon(item.icon)}
                  </span>
                  {!collapsed && <span className="ws-dock-label">{item.label}</span>}
                </button>
              ) : (
                <a
                  className="ws-dock-item"
                  href={safeHref || '#'}
                  target="_blank"
                  rel="noopener noreferrer"
                  title={`${item.label} (${safeHref})`}
                >
                  <span className="ws-dock-icon-circle" aria-hidden="true">
                    {renderDockIcon(item.icon)}
                  </span>
                  {!collapsed && (
                    <>
                      <span className="ws-dock-label">{item.label}</span>
                      <ExternalLink size={12} className="ws-dock-ext" />
                    </>
                  )}
                </a>
              )}

              {editing && !collapsed && (
                <div className="ws-dock-edit-controls">
                  <button
                    type="button"
                    className="ws-dock-mini-btn"
                    disabled={idx === 0}
                    aria-label={`Move ${item.label} up`}
                    onClick={() => onMoveShortcut(item.id, -1)}
                  >
                    <ChevronUp size={12} />
                  </button>
                  <button
                    type="button"
                    className="ws-dock-mini-btn"
                    disabled={idx === shortcuts.length - 1}
                    aria-label={`Move ${item.label} down`}
                    onClick={() => onMoveShortcut(item.id, 1)}
                  >
                    <ChevronDown size={12} />
                  </button>
                  <button
                    type="button"
                    className="ws-dock-mini-btn"
                    aria-label={`Remove ${item.label}`}
                    onClick={() => onRemoveShortcut(item.id)}
                  >
                    <X size={12} />
                  </button>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </section>
  );
};
