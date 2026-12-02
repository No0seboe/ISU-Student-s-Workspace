import React, { useMemo, useRef, useState } from 'react';
import { parseWikiLinks } from '../store';
import type { NoteItem } from '../types';

interface MindMapGraphProps {
  notes: NoteItem[];
  activeNoteId: string;
  onSelectNote: (noteId: string) => void;
}

const SUBJECT_PALETTE = [
  '#38BDF8',
  '#10B981',
  '#F59E0B',
  '#A78BFA',
  '#F472B6',
  '#2DD4BF',
];

export const MindMapGraph: React.FC<MindMapGraphProps> = ({
  notes,
  activeNoteId,
  onSelectNote,
}) => {
  const svgRef = useRef<SVGSVGElement | null>(null);
  const [offsets, setOffsets] = useState<Record<string, { x: number; y: number }>>({});
  const [draggingId, setDraggingId] = useState<string | null>(null);
  const [hoveredId, setHoveredId] = useState<string | null>(null);

  const width = 820;
  const height = 430;
  const cx = width / 2;
  const cy = height / 2;

  const subjectColorMap = useMemo(() => {
    const map = new Map<string, string>();
    const subjects = Array.from(new Set(notes.map((n) => n.subject)));
    subjects.forEach((subj, i) => {
      map.set(subj, SUBJECT_PALETTE[i % SUBJECT_PALETTE.length]);
    });
    return map;
  }, [notes]);

  const nodes = useMemo(() => {
    const count = Math.max(1, notes.length);
    const rx = Math.min(310, 140 + count * 22);
    const ry = Math.min(155, 95 + count * 10);
    return notes.map((note, idx) => {
      const angle = (idx / count) * Math.PI * 2 - Math.PI / 2;
      const baseX = cx + Math.cos(angle) * rx;
      const baseY = cy + Math.sin(angle) * ry;
      const custom = offsets[note.id];
      return {
        id: note.id,
        title: note.title,
        subject: note.subject,
        x: custom ? custom.x : baseX,
        y: custom ? custom.y : baseY,
        color: subjectColorMap.get(note.subject) || SUBJECT_PALETTE[0],
      };
    });
  }, [notes, offsets, subjectColorMap, cx, cy]);

  const edges = useMemo(() => {
    const byTitle = new Map<string, string>();
    for (const n of notes) {
      byTitle.set(n.title.toLowerCase(), n.id);
    }
    const list: Array<{ from: string; to: string }> = [];
    for (const n of notes) {
      const links = parseWikiLinks(n.content);
      for (const targetTitle of links) {
        const targetId = byTitle.get(targetTitle.toLowerCase());
        if (targetId && targetId !== n.id) {
          list.push({ from: n.id, to: targetId });
        }
      }
    }
    return list;
  }, [notes]);

  const nodeMap = useMemo(() => {
    const map = new Map<string, (typeof nodes)[number]>();
    nodes.forEach((n) => map.set(n.id, n));
    return map;
  }, [nodes]);

  function handlePointerMove(e: React.PointerEvent<SVGSVGElement>) {
    if (!draggingId || !svgRef.current) return;
    const rect = svgRef.current.getBoundingClientRect();
    const scaleX = width / rect.width;
    const scaleY = height / rect.height;
    const nextX = Math.max(64, Math.min(width - 64, (e.clientX - rect.left) * scaleX));
    const nextY = Math.max(44, Math.min(height - 44, (e.clientY - rect.top) * scaleY));
    setOffsets((prev) => ({ ...prev, [draggingId]: { x: nextX, y: nextY } }));
  }

  return (
    <div className="ws-graph-container">
      <div className="ws-graph-legend">
        {Array.from(subjectColorMap.entries()).map(([subj, color]) => (
          <span key={subj} className="ws-graph-legend-item">
            <span className="ws-graph-swatch" style={{ backgroundColor: color }} />
            <span>{subj}</span>
          </span>
        ))}
        <span className="ws-muted-xs" style={{ marginLeft: 'auto' }}>
          {nodes.length} notes · {edges.length} [[wiki-links]] · Drag nodes or click to open
        </span>
      </div>

      <svg
        ref={svgRef}
        className="ws-graph-svg"
        viewBox={`0 0 ${width} ${height}`}
        onPointerMove={handlePointerMove}
        onPointerUp={() => setDraggingId(null)}
        onPointerLeave={() => setDraggingId(null)}
        role="img"
        aria-label="Visual mind map of linked student notes"
      >
        <defs>
          <marker
            id="ws-arrow"
            viewBox="0 0 10 10"
            refX="22"
            refY="5"
            markerWidth="6"
            markerHeight="6"
            orient="auto-start-reverse"
          >
            <path d="M 0 1 L 10 5 L 0 9 z" fill="var(--ws-accent)" opacity="0.65" />
          </marker>
        </defs>

        {/* Edges */}
        {edges.map((edge, idx) => {
          const from = nodeMap.get(edge.from);
          const to = nodeMap.get(edge.to);
          if (!from || !to) return null;
          const highlighted =
            hoveredId === edge.from ||
            hoveredId === edge.to ||
            activeNoteId === edge.from ||
            activeNoteId === edge.to;
          const midX = (from.x + to.x) / 2;
          const midY = (from.y + to.y) / 2 - 18;
          return (
            <path
              key={`${edge.from}-${edge.to}-${idx}`}
              d={`M ${from.x} ${from.y} Q ${midX} ${midY} ${to.x} ${to.y}`}
              fill="none"
              stroke={highlighted ? 'var(--ws-accent)' : 'var(--ws-border-strong)'}
              strokeWidth={highlighted ? 2.2 : 1.3}
              opacity={highlighted ? 0.92 : 0.45}
              markerEnd="url(#ws-arrow)"
            />
          );
        })}

        {/* Nodes */}
        {nodes.map((node) => {
          const isActive = node.id === activeNoteId;
          const isHovered = node.id === hoveredId;
          const shortTitle =
            node.title.length > 22 ? `${node.title.slice(0, 21)}…` : node.title;
          return (
            <g
              key={node.id}
              transform={`translate(${node.x}, ${node.y})`}
              className="ws-graph-node"
              onPointerDown={(e) => {
                e.stopPropagation();
                setDraggingId(node.id);
              }}
              onPointerEnter={() => setHoveredId(node.id)}
              onPointerLeave={() => setHoveredId(null)}
              onClick={() => onSelectNote(node.id)}
            >
              {(isActive || isHovered) && (
                <circle r="24" fill={node.color} opacity="0.2" />
              )}
              <circle
                r={isActive ? 16 : 13}
                fill="var(--ws-surface)"
                stroke={node.color}
                strokeWidth={isActive ? 3 : 2}
              />
              <circle r="4.5" fill={node.color} />
              <rect
                x="-76"
                y="21"
                width="152"
                height="22"
                rx="6"
                fill="var(--ws-surface-elevated)"
                stroke={isActive ? node.color : 'var(--ws-border)'}
                strokeWidth="1"
              />
              <text
                x="0"
                y="35"
                textAnchor="middle"
                fill="var(--ws-text)"
                fontSize="11"
                fontWeight={isActive ? '700' : '500'}
              >
                {shortTitle}
              </text>
            </g>
          );
        })}
      </svg>
    </div>
  );
};
