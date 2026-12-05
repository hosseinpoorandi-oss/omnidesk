const { contextBridge, ipcRenderer: r } = require('electron')
contextBridge.exposeInMainWorld('omni', { setBg: v => r.invoke('bg:set', v), market: () => r.invoke('market'), telemetry: () => r.invoke('telemetry'), openWidget: (n, o) => r.invoke('widget:open', n, o),
  setWidget: (n, o) => r.invoke('widget:set', n, o), closeWidget: n => r.invoke('widget:close', n) })
