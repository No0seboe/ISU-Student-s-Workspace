import React, { useEffect, useRef, useState } from 'react';
import { Check, ChevronDown } from 'lucide-react';

export interface SelectOption {
  value: string;
  label: string;
}

interface WorkstationSelectProps {
  value: string;
  options: SelectOption[];
  onChange: (value: string) => void;
  ariaLabel?: string;
  className?: string;
  placeholder?: string;
}

export const WorkstationSelect: React.FC<WorkstationSelectProps> = ({
  value,
  options,
  onChange,
  ariaLabel,
  className = '',
  placeholder = 'Select option',
}) => {
  const [open, setOpen] = useState(false);
  const [highlightIndex, setHighlightIndex] = useState<number>(() =>
    Math.max(
      0,
      options.findIndex((opt) => opt.value === value)
    )
  );
  const rootRef = useRef<HTMLDivElement | null>(null);

  const selectedOption = options.find((opt) => opt.value === value) || null;

  useEffect(() => {
    if (!open) return;
    const idx = options.findIndex((opt) => opt.value === value);
    setHighlightIndex(idx >= 0 ? idx : 0);

    function handleClickOutside(e: MouseEvent) {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    }
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') {
        setOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [open, options, value]);

  function handleTriggerKeyDown(e: React.KeyboardEvent<HTMLButtonElement>) {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      if (!open) {
        setOpen(true);
      } else {
        setHighlightIndex((prev) => (prev + 1) % Math.max(1, options.length));
      }
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      if (!open) {
        setOpen(true);
      } else {
        setHighlightIndex(
          (prev) => (prev - 1 + options.length) % Math.max(1, options.length)
        );
      }
    } else if (e.key === 'Enter' || e.key === ' ') {
      if (open && options[highlightIndex]) {
        e.preventDefault();
        onChange(options[highlightIndex].value);
        setOpen(false);
      }
    }
  }

  return (
    <div
      ref={rootRef}
      className={`ws-select-wrap ${open ? 'is-open' : ''} ${className}`.trim()}
    >
      <button
        type="button"
        className="ws-select-trigger"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-label={ariaLabel}
        onClick={() => setOpen((prev) => !prev)}
        onKeyDown={handleTriggerKeyDown}
      >
        <span className="ws-select-value">
          {selectedOption ? selectedOption.label : placeholder}
        </span>
        <ChevronDown size={15} className="ws-select-chevron" aria-hidden="true" />
      </button>

      {open && (
        <div
          className="ws-select-menu"
          role="listbox"
          aria-label={ariaLabel || 'Options'}
        >
          {options.map((opt, idx) => {
            const isSelected = opt.value === value;
            const isHighlighted = idx === highlightIndex;
            return (
              <button
                key={opt.value}
                type="button"
                role="option"
                aria-selected={isSelected}
                className={`ws-select-option ${isSelected ? 'is-selected' : ''} ${
                  isHighlighted ? 'is-highlighted' : ''
                }`}
                onMouseEnter={() => setHighlightIndex(idx)}
                onClick={() => {
                  onChange(opt.value);
                  setOpen(false);
                }}
              >
                <span className="ws-select-option-label">{opt.label}</span>
                {isSelected && (
                  <Check size={14} className="ws-select-check" aria-hidden="true" />
                )}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
};
