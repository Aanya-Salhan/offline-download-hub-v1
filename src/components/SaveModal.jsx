import React, { useState, useEffect, useRef } from 'react';

export default function SaveModal({ folders, onClose, onSaved, onFoldersChanged }) {
  const [url, setUrl] = useState('');
  const [title, setTitle] = useState('');
  const [folderId, setFolderId] = useState('');
  const [tags, setTags] = useState('');
  const [newFolderName, setNewFolderName] = useState('');
  const [creatingFolder, setCreatingFolder] = useState(false);
  const [fetchingMeta, setFetchingMeta] = useState(false);
  const [saving, setSaving] = useState(false);
  const [progress, setProgress] = useState('');
  const [error, setError] = useState('');
  const urlInputRef = useRef();

  useEffect(() => {
    urlInputRef.current?.focus();

    // Listen for save progress updates
    const unlisten = window.deeplib.onSaveProgress((data) => {
      setProgress(data.message || '');
    });
    return unlisten;
  }, []);

  const handleUrlBlur = async () => {
    if (!url.trim() || title) return;
    setFetchingMeta(true);
    try {
      const meta = await window.deeplib.fetchMeta(url.trim());
      if (meta?.title) setTitle(meta.title);
    } catch {}
    setFetchingMeta(false);
  };

  const handleCreateFolder = async () => {
    const name = newFolderName.trim();
    if (!name) return;
    const folder = await window.deeplib.createFolder(name);
    setFolderId(String(folder.id));
    setCreatingFolder(false);
    setNewFolderName('');
    onFoldersChanged();
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!url.trim()) { setError('URL is required'); return; }
    setSaving(true);
    setError('');
    setProgress('Starting...');
    try {
      await window.deeplib.saveContent({
        url: url.trim(),
        title: title.trim() || url.trim(),
        folderId: folderId ? parseInt(folderId) : null,
        tags: tags.trim(),
      });
      onSaved();
    } catch (err) {
      setError(err.message || 'Failed to save content');
      setSaving(false);
      setProgress('');
    }
  };

  return (
    <div style={{
      position: 'fixed',
      inset: 0,
      background: 'rgba(0,0,0,0.7)',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      zIndex: 1000,
    }}
      onClick={e => { if (e.target === e.currentTarget && !saving) onClose(); }}
    >
      <div style={{
        background: '#1a1a1a',
        border: '1px solid #2a2a2a',
        borderRadius: 12,
        padding: 28,
        width: '100%',
        maxWidth: 480,
        boxShadow: '0 20px 60px rgba(0,0,0,0.6)',
      }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 24 }}>
          <h2 style={{
            fontFamily: 'DM Serif Display, Georgia, serif',
            fontSize: 20,
            color: '#f0ece4',
            fontWeight: 400,
          }}>
            Add Content
          </h2>
          {!saving && (
            <button onClick={onClose} style={closeBtnStyle}>✕</button>
          )}
        </div>

        {saving ? (
          <div style={{ textAlign: 'center', padding: '20px 0' }}>
            <div style={{
              width: 40,
              height: 40,
              border: '3px solid #2a2a2a',
              borderTop: '3px solid #c8a96e',
              borderRadius: '50%',
              margin: '0 auto 16px',
              animation: 'spin 0.8s linear infinite',
            }} />
            <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
            <div style={{ color: '#8a8480', fontSize: 14 }}>{progress || 'Saving...'}</div>
          </div>
        ) : (
          <form onSubmit={handleSubmit}>
            <Field label="URL *">
              <input
                ref={urlInputRef}
                type="url"
                placeholder="https://youtube.com/watch?v=... or article URL"
                value={url}
                onChange={e => setUrl(e.target.value)}
                onBlur={handleUrlBlur}
                style={inputStyle}
                required
              />
            </Field>

            <Field label="Title">
              <input
                type="text"
                placeholder={fetchingMeta ? 'Fetching title...' : 'Auto-detected from URL'}
                value={title}
                onChange={e => setTitle(e.target.value)}
                style={inputStyle}
                disabled={fetchingMeta}
              />
            </Field>

            <Field label="Folder">
              {creatingFolder ? (
                <div style={{ display: 'flex', gap: 8 }}>
                  <input
                    autoFocus
                    type="text"
                    placeholder="Folder name"
                    value={newFolderName}
                    onChange={e => setNewFolderName(e.target.value)}
                    onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); handleCreateFolder(); } if (e.key === 'Escape') setCreatingFolder(false); }}
                    style={{ ...inputStyle, flex: 1 }}
                  />
                  <button type="button" onClick={handleCreateFolder} style={accentBtnStyle}>Create</button>
                  <button type="button" onClick={() => setCreatingFolder(false)} style={ghostBtnStyle}>Cancel</button>
                </div>
              ) : (
                <div style={{ display: 'flex', gap: 8 }}>
                  <select
                    value={folderId}
                    onChange={e => setFolderId(e.target.value)}
                    style={{ ...inputStyle, flex: 1 }}
                  >
                    <option value="">No folder</option>
                    {folders.map(f => (
                      <option key={f.id} value={f.id}>{f.name}</option>
                    ))}
                  </select>
                  <button
                    type="button"
                    onClick={() => setCreatingFolder(true)}
                    style={ghostBtnStyle}
                  >
                    + New
                  </button>
                </div>
              )}
            </Field>

            <Field label="Tags">
              <input
                type="text"
                placeholder="tag1, tag2, tag3"
                value={tags}
                onChange={e => setTags(e.target.value)}
                style={inputStyle}
              />
            </Field>

            {error && (
              <div style={{ color: '#e05c5c', fontSize: 13, marginBottom: 16 }}>{error}</div>
            )}

            <div style={{ display: 'flex', gap: 10, justifyContent: 'flex-end', marginTop: 8 }}>
              <button type="button" onClick={onClose} style={ghostBtnStyle}>Cancel</button>
              <button type="submit" style={accentBtnStyle}>Save to Library</button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}

function Field({ label, children }) {
  return (
    <div style={{ marginBottom: 16 }}>
      <label style={{ display: 'block', fontSize: 12, color: '#8a8480', marginBottom: 6, textTransform: 'uppercase', letterSpacing: 0.5 }}>
        {label}
      </label>
      {children}
    </div>
  );
}

const inputStyle = {
  width: '100%',
  background: '#222222',
  border: '1px solid #2a2a2a',
  borderRadius: 8,
  padding: '9px 12px',
  color: '#f0ece4',
  fontSize: 14,
  fontFamily: 'DM Sans, sans-serif',
  outline: 'none',
};

const accentBtnStyle = {
  background: '#c8a96e',
  color: '#0f0f0f',
  border: 'none',
  borderRadius: 8,
  padding: '9px 18px',
  fontFamily: 'DM Sans, sans-serif',
  fontWeight: 600,
  fontSize: 14,
  cursor: 'pointer',
  whiteSpace: 'nowrap',
};

const ghostBtnStyle = {
  background: 'transparent',
  color: '#8a8480',
  border: '1px solid #2a2a2a',
  borderRadius: 8,
  padding: '9px 16px',
  fontFamily: 'DM Sans, sans-serif',
  fontSize: 14,
  cursor: 'pointer',
  whiteSpace: 'nowrap',
};

const closeBtnStyle = {
  background: 'none',
  border: 'none',
  color: '#4a4744',
  cursor: 'pointer',
  fontSize: 18,
  padding: 4,
};
