import React, { useState, useEffect, useCallback } from 'react';

function formatTimestamp(seconds) {
  if (seconds == null) return null;
  const s = Math.floor(seconds);
  const m = Math.floor(s / 60);
  const h = Math.floor(m / 60);
  const ss = String(s % 60).padStart(2, '0');
  const mm = String(m % 60).padStart(2, '0');
  if (h > 0) return `${h}:${mm}:${ss}`;
  return `${mm}:${ss}`;
}

function hexToRgba(hex, alpha) {
  const result = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex);
  if (!result) return `rgba(245,200,66,${alpha})`;
  return `rgba(${parseInt(result[1],16)},${parseInt(result[2],16)},${parseInt(result[3],16)},${alpha})`;
}

function formatMarkdown(item, highlights) {
  const savedDate = item.created_at
    ? new Date(item.created_at).toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' })
    : '';
  const lines = [];
  lines.push(`# ${item.title}`);
  lines.push(`Source: ${item.url}`);
  if (savedDate) lines.push(`Saved: ${savedDate}`);
  if (item.tags) lines.push(`Tags: ${item.tags}`);
  lines.push('');
  lines.push('## Highlights');
  lines.push('');
  for (const h of highlights) {
    if (h.type === 'transcript' && h.timestamp_seconds != null) {
      lines.push(`[${formatTimestamp(h.timestamp_seconds)}] ${h.text}`);
    } else {
      lines.push(h.text);
    }
    lines.push('');
  }
  return lines.join('\n').trimEnd();
}

export default function HighlightsView({ item, onBack }) {
  const [highlights, setHighlights] = useState([]);
  const [copied, setCopied] = useState(false);

  const load = useCallback(async () => {
    const data = await window.deeplib.getHighlights(item.id);
    setHighlights(data);
  }, [item.id]);

  useEffect(() => {
    load();
  }, [load]);

  const handleCopyAll = async () => {
    const md = formatMarkdown(item, highlights);
    await window.deeplib.writeClipboard(md);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleDelete = async (id) => {
    await window.deeplib.deleteHighlight(id);
    load();
  };

  const domain = (() => { try { return new URL(item.url).hostname; } catch { return ''; } })();
  const savedDate = item.created_at
    ? new Date(item.created_at).toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' })
    : '';

  return (
    <div style={{ height: '100%', display: 'flex', flexDirection: 'column', overflow: 'hidden', background: '#0f0f0f' }}>
      {/* Top bar */}
      <div style={{
        display: 'flex',
        alignItems: 'center',
        padding: '12px 28px',
        borderBottom: '1px solid #2a2a2a',
        gap: 12,
        flexShrink: 0,
      }}>
        <button onClick={onBack} style={backBtnStyle}>← Back</button>
        <div style={{ flex: 1 }} />
        <button
          onClick={handleCopyAll}
          style={{
            background: copied ? '#52c46e' : '#c8a96e',
            color: '#0f0f0f',
            border: 'none',
            borderRadius: 8,
            padding: '8px 18px',
            fontFamily: 'DM Sans, sans-serif',
            fontWeight: 600,
            fontSize: 13,
            cursor: 'pointer',
            transition: 'background 0.2s',
          }}
          disabled={highlights.length === 0}
        >
          {copied ? '✓ Copied!' : 'Copy All'}
        </button>
      </div>

      {/* Content */}
      <div style={{ flex: 1, overflowY: 'auto', padding: '32px 28px' }}>
        {/* Item header */}
        <div style={{ maxWidth: 800, margin: '0 auto 32px' }}>
          <h1 style={{
            fontFamily: 'DM Serif Display, Georgia, serif',
            fontSize: 28,
            color: '#f0ece4',
            fontWeight: 400,
            marginBottom: 12,
            lineHeight: 1.2,
          }}>
            {item.title}
          </h1>
          <div style={{ display: 'flex', gap: 16, flexWrap: 'wrap', alignItems: 'center' }}>
            {domain && <span style={{ color: '#8a8480', fontSize: 13 }}>{domain}</span>}
            {savedDate && <span style={{ color: '#4a4744', fontSize: 13 }}>{savedDate}</span>}
            <span style={{
              fontSize: 11,
              background: item.type === 'video' ? 'rgba(224,92,92,0.15)' : 'rgba(92,158,224,0.15)',
              color: item.type === 'video' ? '#e05c5c' : '#5c9ee0',
              borderRadius: 4,
              padding: '2px 8px',
              fontWeight: 600,
              textTransform: 'uppercase',
              letterSpacing: 0.5,
            }}>
              {item.type}
            </span>
            {item.tags && item.tags.split(',').filter(Boolean).map(tag => (
              <span key={tag.trim()} style={{ fontSize: 12, color: '#4a4744', background: '#1a1a1a', borderRadius: 4, padding: '2px 7px' }}>
                #{tag.trim()}
              </span>
            ))}
          </div>
        </div>

        {/* Highlights list */}
        <div style={{ maxWidth: 800, margin: '0 auto' }}>
          {highlights.length === 0 ? (
            <div style={{ color: '#4a4744', fontSize: 14, textAlign: 'center', marginTop: 40 }}>
              No highlights yet. Highlight text in the reader or transcript.
            </div>
          ) : (
            highlights.map(h => (
              <HighlightBlock key={h.id} highlight={h} onDelete={handleDelete} />
            ))
          )}
        </div>
      </div>
    </div>
  );
}

function HighlightBlock({ highlight, onDelete }) {
  const [hovered, setHovered] = useState(false);
  const ts = formatTimestamp(highlight.timestamp_seconds);

  return (
    <div
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      style={{
        display: 'flex',
        gap: 0,
        marginBottom: 14,
        borderRadius: 8,
        overflow: 'hidden',
        background: '#1a1a1a',
        border: '1px solid #2a2a2a',
        position: 'relative',
      }}
    >
      {/* Colour bar */}
      <div style={{
        width: 4,
        flexShrink: 0,
        background: highlight.colour || '#f5c842',
        borderRadius: '8px 0 0 8px',
      }} />

      <div style={{ flex: 1, padding: '14px 16px' }}>
        {ts && (
          <div style={{ fontSize: 11, color: '#c8a96e', fontFamily: 'monospace', marginBottom: 6 }}>
            [{ts}]
          </div>
        )}
        <div style={{
          fontSize: 14,
          color: '#f0ece4',
          lineHeight: 1.65,
          fontFamily: 'DM Sans, sans-serif',
        }}>
          {highlight.text}
        </div>
        <div style={{ marginTop: 8, fontSize: 11, color: '#4a4744' }}>
          {new Date(highlight.created_at).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}
          {' · '}
          <span style={{
            display: 'inline-block',
            width: 8,
            height: 8,
            borderRadius: '50%',
            background: highlight.colour,
            verticalAlign: 'middle',
            marginRight: 4,
          }} />
          {highlight.type}
        </div>
      </div>

      {/* Delete button */}
      {hovered && (
        <button
          onClick={() => onDelete(highlight.id)}
          style={{
            position: 'absolute',
            top: 10,
            right: 10,
            background: 'none',
            border: 'none',
            color: '#4a4744',
            cursor: 'pointer',
            fontSize: 14,
            padding: 4,
          }}
          title="Remove highlight"
        >
          ✕
        </button>
      )}
    </div>
  );
}

const backBtnStyle = {
  background: 'none',
  border: 'none',
  color: '#8a8480',
  cursor: 'pointer',
  fontSize: 14,
  fontFamily: 'DM Sans, sans-serif',
  padding: '4px 0',
};
