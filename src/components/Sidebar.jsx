import React, { useState } from 'react';

export default function Sidebar({
  folders,
  selectedFolder,
  onSelectFolder,
  onSelectDashboard,
  onFoldersChanged,
  currentView,
}) {
  const [creatingFolder, setCreatingFolder] = useState(false);
  const [newFolderName, setNewFolderName] = useState('');

  const handleCreateFolder = async () => {
    const name = newFolderName.trim();
    if (!name) { setCreatingFolder(false); return; }
    await window.deeplib.createFolder(name);
    setNewFolderName('');
    setCreatingFolder(false);
    onFoldersChanged();
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Enter') handleCreateFolder();
    if (e.key === 'Escape') { setCreatingFolder(false); setNewFolderName(''); }
  };

  return (
    <aside style={{
      width: 220,
      minWidth: 220,
      background: '#1a1a1a',
      borderRight: '1px solid #2a2a2a',
      display: 'flex',
      flexDirection: 'column',
      height: '100%',
      overflow: 'hidden',
    }}>
      {/* Logo */}
      <div style={{
        padding: '20px 20px 16px',
        borderBottom: '1px solid #2a2a2a',
        flexShrink: 0,
      }}>
        <div style={{
          fontFamily: 'DM Serif Display, Georgia, serif',
          fontSize: 22,
          color: '#c8a96e',
          letterSpacing: '-0.5px',
        }}>
          DeepLib
        </div>
        <div style={{ fontSize: 11, color: '#4a4744', marginTop: 2 }}>
          Offline Library
        </div>
      </div>

      {/* Nav */}
      <nav style={{ flex: 1, overflowY: 'auto', padding: '12px 0' }}>
        {/* Dashboard link */}
        <button
          onClick={onSelectDashboard}
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 10,
            width: '100%',
            padding: '8px 20px',
            background: currentView === 'dashboard' && !selectedFolder ? 'rgba(200,169,110,0.1)' : 'transparent',
            border: 'none',
            color: currentView === 'dashboard' && !selectedFolder ? '#c8a96e' : '#8a8480',
            fontSize: 14,
            fontFamily: 'DM Sans, sans-serif',
            cursor: 'pointer',
            textAlign: 'left',
            borderLeft: currentView === 'dashboard' && !selectedFolder ? '2px solid #c8a96e' : '2px solid transparent',
          }}
        >
          <span style={{ fontSize: 16 }}>⊡</span>
          Dashboard
        </button>

        {/* Folders section */}
        <div style={{ marginTop: 16 }}>
          <div style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            padding: '4px 20px 8px',
          }}>
            <span style={{ fontSize: 11, color: '#4a4744', textTransform: 'uppercase', letterSpacing: 1 }}>
              Folders
            </span>
            <button
              onClick={() => setCreatingFolder(true)}
              style={{
                background: 'none',
                border: 'none',
                color: '#4a4744',
                cursor: 'pointer',
                fontSize: 18,
                lineHeight: 1,
                padding: '0 2px',
              }}
              title="New folder"
            >
              +
            </button>
          </div>

          {/* Folder list */}
          {folders.map(folder => (
            <button
              key={folder.id}
              onClick={() => onSelectFolder(folder)}
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                width: '100%',
                padding: '7px 20px',
                background: selectedFolder?.id === folder.id ? 'rgba(200,169,110,0.1)' : 'transparent',
                border: 'none',
                color: selectedFolder?.id === folder.id ? '#c8a96e' : '#8a8480',
                fontSize: 14,
                fontFamily: 'DM Sans, sans-serif',
                cursor: 'pointer',
                textAlign: 'left',
                borderLeft: selectedFolder?.id === folder.id ? '2px solid #c8a96e' : '2px solid transparent',
              }}
            >
              <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                📁 {folder.name}
              </span>
              <span style={{
                fontSize: 11,
                color: '#4a4744',
                background: '#222222',
                borderRadius: 10,
                padding: '1px 7px',
                flexShrink: 0,
                marginLeft: 6,
              }}>
                {folder.item_count || 0}
              </span>
            </button>
          ))}

          {/* Create folder input */}
          {creatingFolder && (
            <div style={{ padding: '6px 16px' }}>
              <input
                autoFocus
                type="text"
                placeholder="Folder name"
                value={newFolderName}
                onChange={e => setNewFolderName(e.target.value)}
                onKeyDown={handleKeyDown}
                onBlur={handleCreateFolder}
                style={{
                  width: '100%',
                  background: '#222222',
                  border: '1px solid #c8a96e',
                  borderRadius: 6,
                  padding: '6px 10px',
                  color: '#f0ece4',
                  fontSize: 13,
                  fontFamily: 'DM Sans, sans-serif',
                  outline: 'none',
                }}
              />
            </div>
          )}
        </div>
      </nav>

      {/* Footer */}
      <div style={{
        padding: '12px 20px',
        borderTop: '1px solid #2a2a2a',
        fontSize: 11,
        color: '#4a4744',
        flexShrink: 0,
      }}>
        {folders.length} folder{folders.length !== 1 ? 's' : ''}
      </div>
    </aside>
  );
}
