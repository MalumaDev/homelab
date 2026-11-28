// The bridge given only to the page that manages the desktop app's connections (FR-G-26, FR-G-27): calls to the main
// process, which checks that they come from that page. A sandboxed preload is a CommonJS script.
const { contextBridge, ipcRenderer } = require('electron')
// oxlint-disable typescript/no-unsafe-return -- ipcRenderer.invoke answers `any`; the page states the shapes (client views/connections-data.ts)

contextBridge.exposeInMainWorld('homelabDesktop', {
  list: async () => ipcRenderer.invoke('connections:list'),
  add: async (name, url) => ipcRenderer.invoke('connections:add', name, url),
  rename: async (id, name) => ipcRenderer.invoke('connections:rename', id, name),
  remove: async (id) => ipcRenderer.invoke('connections:remove', id),
  open: async (id) => ipcRenderer.invoke('connections:open', id),
  targets: async (id) => ipcRenderer.invoke('connections:targets', id),
  port: async () => ipcRenderer.invoke('connections:port'),
  setPort: async (port) => ipcRenderer.invoke('connections:setPort', port),
  move: async (collectionId, connectionId, targetId) =>
    ipcRenderer.invoke('connections:move', collectionId, connectionId, targetId),
})
