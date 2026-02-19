import React, { useState, useEffect, useRef, useCallback } from 'react';
import HighlightPopup from './HighlightPopup';

function formatTimestamp(seconds) {
  const s = Math.floor(seconds || 0);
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

export default function TranscriptPanel({ itemId, transcript, currentTime, onSeek, highlights, onHighlightAdded }) {
  const [popup, setPopup] = useState(null); // { x, y, lineIndex, existingId }
  const activeRef = useRef(null);
  const containerRef = useRef(null);
  const popupRef = useRef(null);

  // Find active transcript line
  const activeIndex = transcript.findIndex((line, i) => {
    const next = transcript[i + 1];
    return currentTime >= line.timestamp_seconds && (!next || currentTime < next.timestamp_seconds);
  });

  // Auto-scroll active line into view
  useEffect(() => {
    if (activeRef.current && containerRef.current) {
      activeRef.current.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
  }, [activeIndex]);

  const highlightMap = {};
  for (const hl of highlights) {
    if (hl.type === 'transcript') {
      highlightMap[hl.timestamp_seconds] = hl;
    }
  }

  const handleLineClick = (line, index, e) => {
    const existing = highlightMap[line.timestamp_seconds];
    const rect = e.currentTarget.getBoundingClientRect();
    setPopup({
      x: rect.left + rect.width / 2,
      y: rect.top,
      line,
      existingId: existing?.id || null,
    });
  };

  const handleSeek = (line, e) => {
    e.stopPropagation();
    onSeek(line.timestamp_seconds);
  };

  const handleSelectColour = async (colour) => {
    if (!popup?.line) return;
    await window.deeplib.addHighlight({
      item_id: itemId,
      type: 'transcript',
      text: popup.line.text,
      colour,
      timestamp_seconds: popup.line.timestamp_seconds,
      char_offset_start: null,
      char_offset_end: null,
    });
    setPopup(null);
    onHighlightAdded?.();
  };

  const handleRemove = async () => {
    if (!popup?.existingId) return;
    await window.deeplib.deleteHighlight(popup.existingId);
    setPopup(null);
    onHighlightAdded?.();
  };

  // Close popup on outside click
  useEffect(() => {
    const handler = (e) => {
      if (popup && popupRef.current && !popupRef.current.contains(e.target)) {
        setPopup(null);
      }
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, [popup]);

  if (!transcript || transcript.length === 0) {
    return (
      <div style={{
        height: '100%',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        color: '#4a4744',
        fontSize: 14,
        textAlign: 'center',
        padding: 20,
      }}>
        No transcript available
      </div>
    );
  }

  return (
    <div style={{ height: '100%', display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
      <div style={{
        padding: '12px 16px 10px',
        borderBottom: '1px solid #2a2a2a',
        flexShrink: 0,
      }}>
        <div style={{ fontSize: 12, color: '#4a4744', textTransform: 'uppercase', letterSpacing: 1 }}>
          Transcript
        </div>
      </div>

      <div ref={containerRef} style={{ flex: 1, overflowY: 'auto', padding: '8px 0' }}>
        {transcript.map((line, i) => {
          const isActive = i === activeIndex;
          const hl = highlightMap[line.timestamp_seconds];
          return (
            <div
              key={i}
              ref={isActive ? activeRef : null}
              onClick={(e) => handleLineClick(line, i, e)}
              style={{
                display: 'flex',
                gap: 10,
                padding: '7px 16px',
                cursor: 'pointer',
                borderLeft: isActive ? '2px solid #c8a96e' : '2px solid transparent',
                background: hl
                  ? hexToRgba(hl.colour, 0.18)
                  : isActive
                  ? 'rgba(200,169,110,0.08)'
                  : 'transparent',
                transition: 'background 0.1s',
              }}
              onMouseEnter={e => { if (!isActive) e.currentTarget.style.background = 'rgba(255,255,255,0.03)'; }}
              onMouseLeave={e => {
                if (!isActive) e.currentTarget.style.background = hl ? hexToRgba(hl.colour, 0.18) : 'transparent';
              }}
            >
              <button
                onClick={(e) => handleSeek(line, e)}
                style={{
                  background: 'none',
                  border: 'none',
                  color: isActive ? '#c8a96e' : '#4a4744',
                  fontSize: 11,
                  fontFamily: 'monospace',
                  cursor: 'pointer',
                  padding: 0,
                  minWidth: 42,
                  textAlign: 'right',
                  flexShrink: 0,
                  paddingTop: 2,
                }}
              >
                {formatTimestamp(line.timestamp_seconds)}
              </button>
              <span style={{
                fontSize: 13,
                color: isActive ? '#f0ece4' : '#8a8480',
                lineHeight: 1.6,
                fontFamily: 'DM Sans, sans-serif',
              }}>
                {line.text}
              </span>
            </div>
          );
        })}
      </div>

      {popup && (
        <div ref={popupRef}>
          <HighlightPopup
            x={popup.x}
            y={popup.y}
            isExisting={!!popup.existingId}
            onSelect={handleSelectColour}
            onRemove={handleRemove}
          />
        </div>
      )}
    </div>
  );
}
