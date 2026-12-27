// 班级王朝 — Electron preload（sandbox: true，仅暴露存档白名单 API）。
const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('classDynasty', {
  platform: 'electron',
  save: {
    list: (slot) => ipcRenderer.invoke('cd:save:list', slot),
    read: (slot, seq) => ipcRenderer.invoke('cd:save:read', slot, seq),
    writeAtomic: (slot, seq, text) => ipcRenderer.invoke('cd:save:write', slot, seq, text),
    remove: (slot, seq) => ipcRenderer.invoke('cd:save:remove', slot, seq),
  },
});
