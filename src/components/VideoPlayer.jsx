import React, { useState, useEffect, useRef, useCallback } from 'react';
import TranscriptPanel from './TranscriptPanel';

export default function VideoPlayer({ item, onBack, onOpenHighlights }) {
  const videoRef = useRef(null);
  const [currentTime, setCurrentTime] = useState(0);
  const [highlights, setHighlights] = useState([]);
  const [videoSrc, setVideoSrc] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const transcript = (() => {
    try { return JSON.parse(item.transcript || '[]'); }
    catch { return []; }
  })();

  const loadHighlights = useCallback(async () => {
    const data = await window.deeplib.getHighlights(item.id);
    setHighlights(data);
  }, [item.id]);

  useEffect(() => {
    loadHighlights();
    loadVideo();
  }, [item.id]);

  async function loadVideo() {
    setLoading(true);
    setError(null);
    try {
      if (!item.content_path) throw new Error('No video file found');
      const exists = await window.deeplib.fileExists(item.content_path);
      if (!exists) throw new Error('Video file not found on disk');
      // Use file:// protocol directly — webSecurity is disabled in main.js
      setVideoSrc(`file://${item.content_path}`);
    } catch (err) {
      setError(err.message);
    }
    setLoading(false);
  }

  const handleTimeUpdate = () => {
    const v = videoRef.current;
    if (!v) return;
    setCurrentTime(v.currentTime);
    // Save progress (throttled by natural frequency of timeupdate)
    const progress = v.duration ? v.currentTime / v.duration : 0;
    window.deeplib.updateProgress(item.id, progress);
  };

  const handleSeek = (seconds) => {
    if (videoRef.current) {
      videoRef.current.currentTime = seconds;
      videoRef.current.play();
    }
  };

  const highlightCount = highlights.length;

  return (
    <div style={{ height: '100%', display: 'flex', flexDirection: 'column', overflow: 'hidden', background: '#0f0f0f' }}>
      {/* Top bar */}
      <div style={{
        display: 'flex',
        alignItems: 'center',
        padding: '10px 20px',
        borderBottom: '1px solid #2a2a2a',
        gap: 12,
        flexShrink: 0,
      }}>
        <button onClick={onBack} style={backBtnStyle}>← Back</button>
        <div style={{ flex: 1, overflow: 'hidden' }}>
          <div style={{
            fontSize: 14,
            color: '#f0ece4',
            fontWeight: 500,
            overflow: 'hidden',
            textOverflow: 'ellipsis',
            whiteSpace: 'nowrap',
          }}>
            {item.title}
          </div>
          {item.folder_name && (
            <div style={{ fontSize: 11, color: '#c8a96e' }}>{item.folder_name}</div>
          )}
        </div>
        {item.tags && (
          <div style={{ display: 'flex', gap: 4 }}>
            {item.tags.split(',').filter(Boolean).map(tag => (
              <span key={tag.trim()} style={{
                fontSize: 11,
                color: '#4a4744',
                background: '#1a1a1a',
                border: '1px solid #2a2a2a',
                borderRadius: 4,
                padding: '2px 7px',
              }}>
                #{tag.trim()}
              </span>
            ))}
          </div>
        )}
      </div>

      {/* Split layout */}
      <div style={{ flex: 1, display: 'flex', overflow: 'hidden' }}>
        {/* Video panel (60%) */}
        <div style={{
          width: '60%',
          display: 'flex',
          flexDirection: 'column',
          background: '#000',
          borderRight: '1px solid #2a2a2a',
        }}>
          {loading ? (
            <div style={centerStyle}>
              <div style={{ color: '#4a4744', fontSize: 14 }}>Loading video...</div>
            </div>
          ) : error ? (
            <div style={centerStyle}>
              <div style={{ color: '#e05c5c', fontSize: 14, textAlign: 'center', padding: 20 }}>
                {error}
              </div>
            </div>
          ) : (
            <video
              ref={videoRef}
              src={videoSrc}
              controls
              onTimeUpdate={handleTimeUpdate}
              onLoadedData={() => {
                // Restore progress
                if (item.progress && videoRef.current) {
                  videoRef.current.currentTime = item.progress * videoRef.current.duration;
                }
              }}
              style={{
                width: '100%',
                height: '100%',
                objectFit: 'contain',
                background: '#000',
              }}
            />
          )}
        </div>

        {/* Transcript panel (40%) */}
        <div style={{ width: '40%', background: '#0f0f0f', overflow: 'hidden' }}>
          <TranscriptPanel
            itemId={item.id}
            transcript={transcript}
            currentTime={currentTime}
            onSeek={handleSeek}
            highlights={highlights}
            onHighlightAdded={loadHighlights}
          />
        </div>
      </div>

      {/* Floating highlights button */}
      <button
        onClick={onOpenHighlights}
        style={{
          position: 'fixed',
          bottom: 28,
          right: 28,
          background: '#c8a96e',
          color: '#0f0f0f',
          border: 'none',
          borderRadius: 24,
          padding: '10px 18px',
          fontFamily: 'DM Sans, sans-serif',
          fontWeight: 600,
          fontSize: 13,
          cursor: 'pointer',
          boxShadow: '0 4px 16px rgba(200,169,110,0.3)',
          display: 'flex',
          alignItems: 'center',
          gap: 6,
          zIndex: 100,
        }}
      >
        ✦ Highlights
        {highlightCount > 0 && (
          <span style={{
            background: 'rgba(0,0,0,0.2)',
            borderRadius: 10,
            padding: '1px 6px',
            fontSize: 11,
          }}>
            {highlightCount}
          </span>
        )}
      </button>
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
  flexShrink: 0,
};

const centerStyle = {
  flex: 1,
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
};
