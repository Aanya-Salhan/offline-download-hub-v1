import React, { useState, useEffect, useCallback } from 'react';
import Sidebar from './components/Sidebar';
import Dashboard from './components/Dashboard';
import FolderView from './components/FolderView';
import ArticleReader from './components/ArticleReader';
import VideoPlayer from './components/VideoPlayer';
import HighlightsView from './components/HighlightsView';
import SaveModal from './components/SaveModal';
import SearchBar from './components/SearchBar';

export default function App() {
  const [view, setView] = useState('dashboard'); // 'dashboard' | 'folder' | 'article' | 'video' | 'highlights' | 'search'
  const [selectedFolder, setSelectedFolder] = useState(null);
  const [selectedItem, setSelectedItem] = useState(null);
  const [previousView, setPreviousView] = useState(null);
  const [folders, setFolders] = useState([]);
  const [showSaveModal, setShowSaveModal] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');

  const loadFolders = useCallback(async () => {
    const data = await window.deeplib.getFolders();
    setFolders(data);
  }, []);

  useEffect(() => {
    loadFolders();
  }, [loadFolders]);

  const navigate = useCallback((newView, data = null) => {
    setPreviousView({ view, selectedFolder, selectedItem });
    if (newView === 'folder') {
      setSelectedFolder(data);
      setSelectedItem(null);
    } else if (newView === 'article' || newView === 'video') {
      setSelectedItem(data);
    } else if (newView === 'highlights') {
      setSelectedItem(data);
    } else if (newView === 'search') {
      setSearchQuery(data || '');
    }
    setView(newView);
  }, [view, selectedFolder, selectedItem]);

  const goBack = useCallback(() => {
    if (previousView) {
      setView(previousView.view);
      setSelectedFolder(previousView.selectedFolder);
      setSelectedItem(previousView.selectedItem);
      setPreviousView(null);
    } else {
      setView('dashboard');
      setSelectedFolder(null);
      setSelectedItem(null);
    }
  }, [previousView]);

  const openItem = useCallback((item) => {
    const itemView = item.type === 'video' ? 'video' : 'article';
    navigate(itemView, item);
  }, [navigate]);

  const openHighlights = useCallback((item) => {
    navigate('highlights', item);
  }, [navigate]);

  const handleSaved = useCallback(() => {
    setShowSaveModal(false);
    loadFolders();
    // If we're in a folder view, refresh it
    if (view === 'dashboard') {
      // Dashboard will auto-refresh via its own effect
    }
  }, [view, loadFolders]);

  return (
    <div style={{ display: 'flex', height: '100vh', background: '#0f0f0f', overflow: 'hidden' }}>
      {/* Sidebar */}
      <Sidebar
        folders={folders}
        selectedFolder={selectedFolder}
        onSelectFolder={(folder) => navigate('folder', folder)}
        onSelectDashboard={() => { setView('dashboard'); setSelectedFolder(null); setSelectedItem(null); }}
        onFoldersChanged={loadFolders}
        currentView={view}
      />

      {/* Main area */}
      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
        {/* Top bar */}
        {view !== 'article' && view !== 'video' && view !== 'highlights' && (
          <div style={{
            display: 'flex',
            alignItems: 'center',
            padding: '12px 24px',
            borderBottom: '1px solid #2a2a2a',
            background: '#0f0f0f',
            gap: 12,
            flexShrink: 0,
          }}>
            <SearchBar
              value={searchQuery}
              onChange={setSearchQuery}
              onSearch={(q) => navigate('search', q)}
            />
            <button
              onClick={() => setShowSaveModal(true)}
              style={{
                background: '#c8a96e',
                color: '#0f0f0f',
                border: 'none',
                borderRadius: 8,
                padding: '9px 20px',
                fontFamily: 'DM Sans, sans-serif',
                fontWeight: 600,
                fontSize: 14,
                cursor: 'pointer',
                whiteSpace: 'nowrap',
                flexShrink: 0,
              }}
            >
              + Add Content
            </button>
          </div>
        )}

        {/* Content area */}
        <div style={{ flex: 1, overflow: 'hidden' }}>
          {view === 'dashboard' && (
            <Dashboard onOpenItem={openItem} onOpenHighlights={openHighlights} folders={folders} />
          )}
          {view === 'folder' && (
            <FolderView
              folder={selectedFolder}
              onOpenItem={openItem}
              onOpenHighlights={openHighlights}
              onFoldersChanged={loadFolders}
            />
          )}
          {view === 'search' && (
            <FolderView
              searchQuery={searchQuery}
              onOpenItem={openItem}
              onOpenHighlights={openHighlights}
              onFoldersChanged={loadFolders}
            />
          )}
          {view === 'article' && selectedItem && (
            <ArticleReader
              item={selectedItem}
              onBack={goBack}
              onOpenHighlights={() => openHighlights(selectedItem)}
            />
          )}
          {view === 'video' && selectedItem && (
            <VideoPlayer
              item={selectedItem}
              onBack={goBack}
              onOpenHighlights={() => openHighlights(selectedItem)}
            />
          )}
          {view === 'highlights' && selectedItem && (
            <HighlightsView
              item={selectedItem}
              onBack={goBack}
            />
          )}
        </div>
      </div>

      {showSaveModal && (
        <SaveModal
          folders={folders}
          onClose={() => setShowSaveModal(false)}
          onSaved={handleSaved}
          onFoldersChanged={loadFolders}
        />
      )}
    </div>
  );
}
