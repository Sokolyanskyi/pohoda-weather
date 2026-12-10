/**
 * Мост между окнами и main-процессом. Окна приложения и виджетов получают
 * только этот узкий API: ни require, ни ipcRenderer наружу не отдаются.
 */
const { contextBridge, ipcRenderer } = require("electron");

function subscribe(channel) {
  return (handler) => {
    if (typeof handler !== "function") return () => {};
    const listener = (_event, payload) => handler(payload);
    ipcRenderer.on(channel, listener);
    return () => ipcRenderer.removeListener(channel, listener);
  };
}

contextBridge.exposeInMainWorld("pohoda", {
  desktop: true,
  assets: () => ipcRenderer.invoke("pohoda:assets"),
  init: () => ipcRenderer.invoke("pohoda:init"),
  state: () => ipcRenderer.invoke("pohoda:state"),
  preview: () => ipcRenderer.invoke("pohoda:preview"),
  add: (kind) => ipcRenderer.invoke("pohoda:add", kind),
  update: (id, patch) => ipcRenderer.invoke("pohoda:update", id, patch),
  remove: (id) => ipcRenderer.invoke("pohoda:remove", id),
  global: (patch) => ipcRenderer.invoke("pohoda:global", patch),
  search: (query) => ipcRenderer.invoke("pohoda:search", query),
  action: (type) => ipcRenderer.send("pohoda:action", type),
  widgetMenu: (id) => ipcRenderer.send("pohoda:widget-menu", id),
  refresh: () => ipcRenderer.send("pohoda:refresh"),
  openApp: () => ipcRenderer.send("pohoda:open-app"),
  openManage: () => ipcRenderer.send("pohoda:open-manage"),
  onData: subscribe("pohoda:data"),
  onState: subscribe("pohoda:state"),
  onPreview: subscribe("pohoda:preview"),
});
