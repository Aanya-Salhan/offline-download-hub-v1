import React, { useState, useEffect, useCallback } from 'react';
import ContentCard from './ContentCard';

const FILTER_TABS = [
  { key: 'all', label: 'All' },
  { key: 'article', label: 'Articles' },
  { key: 'video', label: 'Videos' },
];

export default function FolderView({ folder, searchQuery, onOpenItem, onOpenHighlights, onFoldersChanged }) {
  const [items, setItems] = useState([]);
  const [filter, setFilter] = useState('all');
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    const result = await window.deeplib.getItems({
      folderId: folder?.id || undefined,
      type: filter === 'all' ? undefined : filter,
      search: searchQuery || undefined,
    });
    setItems(result);
    setLoading(false);
  }, [folder, filter, searchQuery]);

  useEffect(() => {
    load();
  }, [load]);

  const title = searchQuery
    ? `Search: "${searchQuery}"`
    : folder
    ? folder.name
    : 'All Items';

  return (
    <div style={{ height: '100%', display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
      {/* Header */}
      <div style={{
        padding: '20px 28px 0',
        flexShrink: 0,
      }}>
        <h1 style={{
          fontFamily: 'DM Serif Display, Georgia, serif',
          fontSize: 24,
          color: '#f0ece4',
          fontWeight: 400,
          marginBottom: 16,
        }}>
          {title}
        </h1>

        {/* Filter tabs */}
        <div style={{ display: 'flex', gap: 4, borderBottom: '1px solid #2a2a2a' }}>
          {FILTER_TABS.map(tab => (
            <button
              key={tab.key}
              onClick={() => setFilter(tab.key)}
              style={{
                padding: '8px 16px',
                background: 'none',
                border: 'none',
                color: filter === tab.key ? '#c8a96e' : '#8a8480',
                fontSize: 14,
                fontFamily: 'DM Sans, sans-serif',
                cursor: 'pointer',
                borderBottom: filter === tab.key ? '2px solid #c8a96e' : '2px solid transparent',
                marginBottom: -1,
              }}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* Content */}
      <div style={{ flex: 1, overflowY: 'auto', padding: '20px 28px' }}>
        {loading ? (
          <div style={{ color: '#4a4744', fontSize: 14 }}>Loading...</div>
        ) : items.length === 0 ? (
          <div style={{ color: '#4a4744', fontSize: 14, marginTop: 20 }}>
            {searchQuery ? 'No results found.' : 'No items in this folder yet.'}
          </div>
        ) : (
          <div style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fill, minmax(240px, 1fr))',
            gap: 18,
          }}>
            {items.map(item => (
              <ContentCard
                key={item.id}
                item={item}
                onClick={onOpenItem}
                onOpenHighlights={onOpenHighlights}
                onDelete={() => { load(); onFoldersChanged?.(); }}
              />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
