import React, { useState, useEffect, useCallback } from 'react';
import ContentCard from './ContentCard';

export default function Dashboard({ onOpenItem, onOpenHighlights, folders }) {
  const [data, setData] = useState({ inProgress: [], recent: [] });
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    const result = await window.deeplib.getRecentItems();
    setData(result);
    setLoading(false);
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  if (loading) return (
    <div style={centerStyle}>
      <div style={{ color: '#4a4744', fontSize: 14 }}>Loading library...</div>
    </div>
  );

  const hasContent = data.inProgress.length > 0 || data.recent.length > 0;

  if (!hasContent) return (
    <div style={centerStyle}>
      <div style={{ textAlign: 'center' }}>
        <div style={{
          fontFamily: 'DM Serif Display, Georgia, serif',
          fontSize: 28,
          color: '#f0ece4',
          marginBottom: 12,
        }}>
          Your library is empty
        </div>
        <div style={{ color: '#8a8480', fontSize: 14 }}>
          Click "Add Content" to save a YouTube video or article.
        </div>
      </div>
    </div>
  );

  return (
    <div style={{ height: '100%', overflowY: 'auto', padding: 28 }}>
      {data.inProgress.length > 0 && (
        <Section title="Continue">
          <Grid>
            {data.inProgress.map(item => (
              <ContentCard
                key={item.id}
                item={item}
                onClick={onOpenItem}
                onOpenHighlights={onOpenHighlights}
                onDelete={load}
              />
            ))}
          </Grid>
        </Section>
      )}

      {data.recent.length > 0 && (
        <Section title="Recently Added">
          <Grid>
            {data.recent.map(item => (
              <ContentCard
                key={item.id}
                item={item}
                onClick={onOpenItem}
                onOpenHighlights={onOpenHighlights}
                onDelete={load}
              />
            ))}
          </Grid>
        </Section>
      )}
    </div>
  );
}

function Section({ title, children }) {
  return (
    <div style={{ marginBottom: 36 }}>
      <h2 style={{
        fontFamily: 'DM Serif Display, Georgia, serif',
        fontSize: 20,
        color: '#f0ece4',
        marginBottom: 16,
        fontWeight: 400,
      }}>
        {title}
      </h2>
      {children}
    </div>
  );
}

function Grid({ children }) {
  return (
    <div style={{
      display: 'grid',
      gridTemplateColumns: 'repeat(auto-fill, minmax(240px, 1fr))',
      gap: 18,
    }}>
      {children}
    </div>
  );
}

const centerStyle = {
  height: '100%',
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
};
