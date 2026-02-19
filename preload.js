const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('deeplib', {
  // Folders
  getFolders: () => ipcRenderer.invoke('db:getFolders'),
  createFolder: (name) => ipcRenderer.invoke('db:createFolder', name),
  deleteFolder: (id) => ipcRenderer.invoke('db:deleteFolder', id),
  renameFolder: (id, name) => ipcRenderer.invoke('db:renameFolder', { id, name }),

  // Items
  getItems: (filters) => ipcRenderer.invoke('db:getItems', filters),
  getItem: (id) => ipcRenderer.invoke('db:getItem', id),
  getRecentItems: () => ipcRenderer.invoke('db:getRecentItems'),
  updateProgress: (id, progress) => ipcRenderer.invoke('db:updateProgress', { id, progress }),
  deleteItem: (id) => ipcRenderer.invoke('db:deleteItem', id),

  // Content saving
  saveContent: (data) => ipcRenderer.invoke('content:save', data),
  fetchMeta: (url) => ipcRenderer.invoke('content:fetchMeta', url),

  // Progress events
  onSaveProgress: (callback) => {
    ipcRenderer.on('save:progress', (_, data) => callback(data));
    return () => ipcRenderer.removeAllListeners('save:progress');
  },

  // Highlights
  getHighlights: (itemId) => ipcRenderer.invoke('db:getHighlights', itemId),
  addHighlight: (highlight) => ipcRenderer.invoke('db:addHighlight', highlight),
  deleteHighlight: (id) => ipcRenderer.invoke('db:deleteHighlight', id),

  // Clipboard
  writeClipboard: (text) => ipcRenderer.invoke('clipboard:write', text),

  // File access
  readFileAsDataUrl: (filePath) => ipcRenderer.invoke('file:readAsDataUrl', filePath),
  readFileText: (filePath) => ipcRenderer.invoke('file:readText', filePath),
  fileExists: (filePath) => ipcRenderer.invoke('file:exists', filePath),
});
