import React, { useState } from 'react';

function formatDate(dateStr) {
  if (!dateStr) return '';
  return new Date(dateStr).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}

export default function ContentCard({ item, onClick, onOpenHighlights, onDelete, onRefresh }) {
  const [showMenu, setShowMenu] = useState(false);

  const handleDelete = async (e) => {
    e.stopPropagation();
    setShowMenu(false);
    if (confirm(`Delete "${item.title}"?`)) {
      await window.deeplib.deleteItem(item.id);
      onDelete?.();
    }
  };

  const handleHighlights = (e) => {
    e.stopPropagation();
    setShowMenu(false);
    onOpenHighlights?.(item);
  };

  return (
    <div
      onClick={() => onClick(item)}
      style={{
        background: '#1a1a1a',
        border: '1px solid #2a2a2a',
        borderRadius: 10,
        overflow: 'hidden',
        cursor: 'pointer',
        position: 'relative',
        transition: 'border-color 0.15s, transform 0.1s',
      }}
      onMouseEnter={e => {
        e.currentTarget.style.borderColor = '#3a3a3a';
        e.currentTarget.style.transform = 'translateY(-1px)';
      }}
      onMouseLeave={e => {
        e.currentTarget.style.borderColor = '#2a2a2a';
        e.currentTarget.style.transform = 'translateY(0)';
      }}
    >
      {/* Thumbnail */}
      <div style={{
        width: '100%',
        aspectRatio: '16/9',
        background: '#222222',
        overflow: 'hidden',
        position: 'relative',
      }}>
        {item.thumbnail_path ? (
          <img
            src={`file://${item.thumbnail_path}`}
            alt={item.title}
            style={{ width: '100%', height: '100%', objectFit: 'cover' }}
            onError={e => { e.target.style.display = 'none'; }}
          />
        ) : (
          <div style={{
            width: '100%',
            height: '100%',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            fontSize: 32,
            color: '#2a2a2a',
          }}>
            {item.type === 'video' ? '▶' : '📄'}
          </div>
        )}

        {/* Type badge */}
        <div style={{
          position: 'absolute',
          top: 8,
          left: 8,
          background: item.type === 'video' ? '#e05c5c' : '#5c9ee0',
          color: '#fff',
          fontSize: 10,
          fontWeight: 700,
          padding: '2px 8px',
          borderRadius: 4,
          textTransform: 'uppercase',
          letterSpacing: 0.5,
        }}>
          {item.type}
        </div>

        {/* Context menu button */}
        <button
          onClick={e => { e.stopPropagation(); setShowMenu(s => !s); }}
          style={{
            position: 'absolute',
            top: 6,
            right: 6,
            background: 'rgba(0,0,0,0.6)',
            border: 'none',
            color: '#f0ece4',
            width: 26,
            height: 26,
            borderRadius: 4,
            cursor: 'pointer',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            fontSize: 16,
          }}
        >
          ⋮
        </button>

        {/* Dropdown menu */}
        {showMenu && (
          <div
            style={{
              position: 'absolute',
              top: 34,
              right: 6,
              background: '#222222',
              border: '1px solid #2a2a2a',
              borderRadius: 6,
              overflow: 'hidden',
              zIndex: 10,
              minWidth: 150,
              boxShadow: '0 4px 12px rgba(0,0,0,0.5)',
            }}
            onMouseLeave={() => setShowMenu(false)}
          >
            <button
              onClick={handleHighlights}
              style={menuItemStyle}
            >
              ✦ View Highlights
            </button>
            <button
              onClick={handleDelete}
              style={{ ...menuItemStyle, color: '#e05c5c' }}
            >
              ✕ Delete
            </button>
          </div>
        )}
      </div>

      {/* Card body */}
      <div style={{ padding: '12px 14px' }}>
        <div style={{
          fontSize: 14,
          fontWeight: 500,
          color: '#f0ece4',
          lineHeight: 1.4,
          marginBottom: 6,
          display: '-webkit-box',
          WebkitLineClamp: 2,
          WebkitBoxOrient: 'vertical',
          overflow: 'hidden',
        }}>
          {item.title}
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
          {item.folder_name && (
            <span style={{
              fontSize: 11,
              color: '#c8a96e',
              background: 'rgba(200,169,110,0.1)',
              borderRadius: 4,
              padding: '2px 7px',
            }}>
              {item.folder_name}
            </span>
          )}
          <span style={{ fontSize: 11, color: '#4a4744' }}>
            {formatDate(item.created_at)}
          </span>
        </div>

        {/* Tags */}
        {item.tags && (
          <div style={{ marginTop: 6, display: 'flex', gap: 4, flexWrap: 'wrap' }}>
            {item.tags.split(',').filter(Boolean).map(tag => (
              <span key={tag.trim()} style={{
                fontSize: 11,
                color: '#4a4744',
                background: '#222222',
                borderRadius: 4,
                padding: '1px 6px',
              }}>
                #{tag.trim()}
              </span>
            ))}
          </div>
        )}

        {/* Progress bar */}
        {item.progress > 0 && (
          <div style={{ marginTop: 8 }}>
            <div style={{
              height: 3,
              background: '#2a2a2a',
              borderRadius: 2,
              overflow: 'hidden',
            }}>
              <div style={{
                height: '100%',
                width: `${Math.min(item.progress * 100, 100)}%`,
                background: '#c8a96e',
                borderRadius: 2,
              }} />
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

const menuItemStyle = {
  display: 'block',
  width: '100%',
  padding: '9px 14px',
  background: 'none',
  border: 'none',
  color: '#f0ece4',
  fontSize: 13,
  fontFamily: 'DM Sans, sans-serif',
  cursor: 'pointer',
  textAlign: 'left',
};
