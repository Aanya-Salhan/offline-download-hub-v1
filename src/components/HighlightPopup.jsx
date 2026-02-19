import React from 'react';

const COLOURS = [
  { key: 'yellow', hex: '#f5c842', label: 'Yellow' },
  { key: 'green', hex: '#52c46e', label: 'Green' },
  { key: 'blue', hex: '#5c9ee0', label: 'Blue' },
];

export default function HighlightPopup({ x, y, onSelect, onRemove, isExisting }) {
  return (
    <div
      style={{
        position: 'fixed',
        left: x,
        top: y,
        background: '#222222',
        border: '1px solid #2a2a2a',
        borderRadius: 8,
        padding: '8px 10px',
        display: 'flex',
        gap: 8,
        alignItems: 'center',
        zIndex: 9999,
        boxShadow: '0 6px 20px rgba(0,0,0,0.5)',
        transform: 'translateX(-50%) translateY(-110%)',
      }}
    >
      {!isExisting && COLOURS.map(c => (
        <button
          key={c.key}
          onClick={() => onSelect(c.hex)}
          title={c.label}
          style={{
            width: 22,
            height: 22,
            borderRadius: '50%',
            background: c.hex,
            border: '2px solid rgba(255,255,255,0.2)',
            cursor: 'pointer',
            transition: 'transform 0.1s',
          }}
          onMouseEnter={e => { e.currentTarget.style.transform = 'scale(1.2)'; }}
          onMouseLeave={e => { e.currentTarget.style.transform = 'scale(1)'; }}
        />
      ))}
      {isExisting && (
        <button
          onClick={onRemove}
          style={{
            background: 'none',
            border: 'none',
            color: '#e05c5c',
            cursor: 'pointer',
            fontSize: 13,
            fontFamily: 'DM Sans, sans-serif',
            padding: '0 4px',
          }}
        >
          Remove highlight
        </button>
      )}
    </div>
  );
}
