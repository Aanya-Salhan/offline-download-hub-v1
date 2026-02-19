/**
 * Formats highlights for an item as clean Obsidian-ready markdown.
 */
function formatHighlightsMarkdown(item, highlights) {
  const savedDate = item.created_at
    ? new Date(item.created_at).toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' })
    : '';

  const lines = [];
  lines.push(`# ${item.title}`);
  lines.push(`Source: ${item.url}`);
  if (savedDate) lines.push(`Saved: ${savedDate}`);
  if (item.tags) lines.push(`Tags: ${item.tags}`);
  lines.push('');
  lines.push('## Highlights');
  lines.push('');

  for (const h of highlights) {
    if (h.type === 'transcript' && h.timestamp_seconds != null) {
      const ts = formatTimestamp(h.timestamp_seconds);
      lines.push(`[${ts}] ${h.text}`);
    } else {
      lines.push(`${h.text}`);
    }
    lines.push('');
  }

  return lines.join('\n').trimEnd();
}

function formatTimestamp(seconds) {
  const s = Math.floor(seconds);
  const m = Math.floor(s / 60);
  const h = Math.floor(m / 60);
  const ss = String(s % 60).padStart(2, '0');
  const mm = String(m % 60).padStart(2, '0');
  if (h > 0) return `${h}:${mm}:${ss}`;
  return `${mm}:${ss}`;
}

module.exports = { formatHighlightsMarkdown, formatTimestamp };
