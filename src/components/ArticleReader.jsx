import React, { useState, useEffect, useRef, useCallback } from 'react';
import HighlightPopup from './HighlightPopup';

const FONT_SIZES = [
  { key: 'sm', label: 'S', size: 14 },
  { key: 'md', label: 'M', size: 16 },
  { key: 'lg', label: 'L', size: 19 },
];

function applyHighlights(html, highlights) {
  // We apply highlights by wrapping character ranges in <mark> spans.
  // This is done after the HTML is set via innerHTML.
  return html; // Raw HTML; highlights applied post-render via DOM
}

export default function ArticleReader({ item, onBack, onOpenHighlights }) {
  const [content, setContent] = useState('');
  const [highlights, setHighlights] = useState([]);
  const [fontSize, setFontSize] = useState('md');
  const [popup, setPopup] = useState(null); // { x, y, selection, existingId }
  const contentRef = useRef(null);
  const popupRef = useRef(null);

  const loadContent = useCallback(async () => {
    if (!item.content_path) return;
    const html = await window.deeplib.readFileText(item.content_path);
    if (html) setContent(html);
  }, [item.content_path]);

  const loadHighlights = useCallback(async () => {
    const data = await window.deeplib.getHighlights(item.id);
    setHighlights(data);
  }, [item.id]);

  useEffect(() => {
    loadContent();
    loadHighlights();
  }, [loadContent, loadHighlights]);

  // Apply highlights to DOM after content renders
  useEffect(() => {
    if (!contentRef.current || !content) return;
    applyHighlightsToDom();
  }, [content, highlights]);

  function applyHighlightsToDom() {
    const container = contentRef.current;
    if (!container) return;

    // Remove existing highlight marks
    container.querySelectorAll('mark[data-hl-id]').forEach(el => {
      const parent = el.parentNode;
      while (el.firstChild) parent.insertBefore(el.firstChild, el);
      parent.removeChild(el);
    });
    container.normalize();

    // Sort highlights by start offset (descending to avoid offset shift)
    const sorted = [...highlights].sort((a, b) => (b.char_offset_start || 0) - (a.char_offset_start || 0));

    for (const hl of sorted) {
      if (hl.type !== 'article' || hl.char_offset_start == null) continue;
      try {
        wrapTextRange(container, hl.char_offset_start, hl.char_offset_end, hl.colour, hl.id);
      } catch {}
    }
  }

  function wrapTextRange(root, start, end, colour, hlId) {
    const range = getTextRange(root, start, end);
    if (!range) return;
    const mark = document.createElement('mark');
    mark.setAttribute('data-hl-id', hlId);
    mark.style.backgroundColor = hexToRgba(colour, 0.35);
    mark.style.borderRadius = '2px';
    mark.style.cursor = 'pointer';
    mark.addEventListener('click', (e) => {
      e.stopPropagation();
      const rect = mark.getBoundingClientRect();
      setPopup({
        x: rect.left + rect.width / 2,
        y: rect.top,
        existingId: hlId,
        selection: null,
      });
    });
    range.surroundContents(mark);
  }

  function getTextOffset(root) {
    let offset = 0;
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    const offsets = [];
    let node;
    while ((node = walker.nextNode())) {
      offsets.push({ node, start: offset, end: offset + node.length });
      offset += node.length;
    }
    return offsets;
  }

  function getTextRange(root, start, end) {
    const offsets = getTextOffset(root);
    let startNode, startOff, endNode, endOff;
    for (const o of offsets) {
      if (startNode == null && o.end > start) {
        startNode = o.node;
        startOff = start - o.start;
      }
      if (endNode == null && o.end >= end) {
        endNode = o.node;
        endOff = end - o.start;
        break;
      }
    }
    if (!startNode || !endNode) return null;
    const range = document.createRange();
    range.setStart(startNode, startOff);
    range.setEnd(endNode, endOff);
    return range;
  }

  function getCharOffset(container, node, offset) {
    const walker = document.createTreeWalker(container, NodeFilter.SHOW_TEXT);
    let total = 0;
    let n;
    while ((n = walker.nextNode())) {
      if (n === node) return total + offset;
      total += n.length;
    }
    return total;
  }

  const handleMouseUp = useCallback(() => {
    const sel = window.getSelection();
    if (!sel || sel.isCollapsed || !contentRef.current) return;

    const text = sel.toString().trim();
    if (!text) return;

    const range = sel.getRangeAt(0);
    if (!contentRef.current.contains(range.commonAncestorContainer)) return;

    const start = getCharOffset(contentRef.current, range.startContainer, range.startOffset);
    const end = getCharOffset(contentRef.current, range.endContainer, range.endOffset);

    const rect = range.getBoundingClientRect();
    setPopup({
      x: rect.left + rect.width / 2,
      y: rect.top,
      selection: { text, start, end },
      existingId: null,
    });
  }, []);

  const handleSelectColour = async (colour) => {
    if (!popup?.selection) return;
    await window.deeplib.addHighlight({
      item_id: item.id,
      type: 'article',
      text: popup.selection.text,
      colour,
      timestamp_seconds: null,
      char_offset_start: popup.selection.start,
      char_offset_end: popup.selection.end,
    });
    window.getSelection()?.removeAllRanges();
    setPopup(null);
    loadHighlights();
  };

  const handleRemoveHighlight = async () => {
    if (!popup?.existingId) return;
    await window.deeplib.deleteHighlight(popup.existingId);
    setPopup(null);
    loadHighlights();
  };

  // Close popup on outside click
  useEffect(() => {
    const handler = (e) => {
      if (popup && popupRef.current && !popupRef.current.contains(e.target)) {
        setPopup(null);
        window.getSelection()?.removeAllRanges();
      }
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, [popup]);

  const fontSizeValue = FONT_SIZES.find(f => f.key === fontSize)?.size || 16;
  const domain = (() => { try { return new URL(item.url).hostname; } catch { return ''; } })();

  return (
    <div style={{ height: '100%', display: 'flex', flexDirection: 'column', overflow: 'hidden', background: '#0f0f0f' }}>
      {/* Top bar */}
      <div style={{
        display: 'flex',
        alignItems: 'center',
        padding: '10px 24px',
        borderBottom: '1px solid #2a2a2a',
        gap: 12,
        flexShrink: 0,
        background: '#0f0f0f',
      }}>
        <button onClick={onBack} style={backBtnStyle}>← Back</button>
        <div style={{ flex: 1 }} />
        {/* Font size controls */}
        <div style={{ display: 'flex', gap: 4, background: '#1a1a1a', borderRadius: 6, padding: 3, border: '1px solid #2a2a2a' }}>
          {FONT_SIZES.map(f => (
            <button
              key={f.key}
              onClick={() => setFontSize(f.key)}
              style={{
                background: fontSize === f.key ? '#c8a96e' : 'transparent',
                color: fontSize === f.key ? '#0f0f0f' : '#8a8480',
                border: 'none',
                borderRadius: 4,
                padding: '4px 10px',
                fontSize: f.size - 2,
                fontFamily: 'DM Sans, sans-serif',
                cursor: 'pointer',
                fontWeight: 500,
              }}
            >
              {f.label}
            </button>
          ))}
        </div>
      </div>

      {/* Article content */}
      <div
        style={{ flex: 1, overflowY: 'auto', display: 'flex', justifyContent: 'center', padding: '40px 24px' }}
        onMouseUp={handleMouseUp}
      >
        <div style={{ width: '100%', maxWidth: 680 }}>
          {/* Meta */}
          <div style={{ marginBottom: 32 }}>
            <h1 style={{
              fontFamily: 'DM Serif Display, Georgia, serif',
              fontSize: 32,
              color: '#f0ece4',
              fontWeight: 400,
              lineHeight: 1.2,
              marginBottom: 12,
            }}>
              {item.title}
            </h1>
            <div style={{ display: 'flex', gap: 16, flexWrap: 'wrap', alignItems: 'center' }}>
              {domain && <span style={{ color: '#8a8480', fontSize: 13 }}>{domain}</span>}
              {item.created_at && (
                <span style={{ color: '#4a4744', fontSize: 13 }}>
                  {new Date(item.created_at).toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' })}
                </span>
              )}
              {item.tags && item.tags.split(',').filter(Boolean).map(tag => (
                <span key={tag.trim()} style={{ fontSize: 12, color: '#4a4744', background: '#1a1a1a', borderRadius: 4, padding: '2px 7px' }}>
                  #{tag.trim()}
                </span>
              ))}
            </div>
          </div>

          {/* Article body */}
          <div
            ref={contentRef}
            className="article-content"
            style={{ fontSize: fontSizeValue, userSelect: 'text' }}
            dangerouslySetInnerHTML={{ __html: extractBody(content) }}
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
        }}
      >
        ✦ Highlights
        {highlights.length > 0 && (
          <span style={{
            background: 'rgba(0,0,0,0.2)',
            borderRadius: 10,
            padding: '1px 6px',
            fontSize: 11,
          }}>
            {highlights.length}
          </span>
        )}
      </button>

      {/* Highlight popup */}
      {popup && (
        <div ref={popupRef}>
          <HighlightPopup
            x={popup.x}
            y={popup.y}
            isExisting={!!popup.existingId}
            onSelect={handleSelectColour}
            onRemove={handleRemoveHighlight}
          />
        </div>
      )}
    </div>
  );
}

function extractBody(html) {
  if (!html) return '';
  // Extract the article body content
  const match = html.match(/<article[^>]*>([\s\S]*?)<\/article>/i);
  if (match) return match[1];
  const bodyMatch = html.match(/<body[^>]*>([\s\S]*?)<\/body>/i);
  if (bodyMatch) return bodyMatch[1];
  return html;
}

function hexToRgba(hex, alpha) {
  const result = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex);
  if (!result) return `rgba(245,200,66,${alpha})`;
  return `rgba(${parseInt(result[1],16)},${parseInt(result[2],16)},${parseInt(result[3],16)},${alpha})`;
}

const backBtnStyle = {
  background: 'none',
  border: 'none',
  color: '#8a8480',
  cursor: 'pointer',
  fontSize: 14,
  fontFamily: 'DM Sans, sans-serif',
  padding: '4px 0',
};
