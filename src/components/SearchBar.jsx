import React, { useState } from 'react';

export default function SearchBar({ value, onChange, onSearch }) {
  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && value.trim()) {
      onSearch(value.trim());
    }
  };

  return (
    <div style={{
      flex: 1,
      maxWidth: 400,
      position: 'relative',
    }}>
      <span style={{
        position: 'absolute',
        left: 12,
        top: '50%',
        transform: 'translateY(-50%)',
        color: '#4a4744',
        fontSize: 14,
        pointerEvents: 'none',
      }}>
        ⌕
      </span>
      <input
        type="text"
        placeholder="Search library..."
        value={value}
        onChange={e => onChange(e.target.value)}
        onKeyDown={handleKeyDown}
        style={{
          width: '100%',
          background: '#1a1a1a',
          border: '1px solid #2a2a2a',
          borderRadius: 8,
          padding: '9px 12px 9px 34px',
          color: '#f0ece4',
          fontSize: 14,
          fontFamily: 'DM Sans, sans-serif',
          outline: 'none',
        }}
        onFocus={e => { e.target.style.borderColor = '#c8a96e'; }}
        onBlur={e => { e.target.style.borderColor = '#2a2a2a'; }}
      />
    </div>
  );
}
