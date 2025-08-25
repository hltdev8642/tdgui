// Preload (placeholder). Expose limited APIs via contextBridge later.
// Preload: expose limited IPC bridge
import { contextBridge, ipcRenderer } from 'electron';

contextBridge.exposeInMainWorld('tdapi', {
  saveProject: (data: string) => ipcRenderer.invoke('project:save', data),
  loadProject: () => ipcRenderer.invoke('project:load'),
  exportLua: (lua: string) => ipcRenderer.invoke('project:exportLua', lua)
});
