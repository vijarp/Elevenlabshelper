const { contextBridge, ipcRenderer } = require("electron");

contextBridge.exposeInMainWorld("api", {
  settingsGet: () => ipcRenderer.invoke("settings:get"),
  settingsSetApiKey: (apiKey) => ipcRenderer.invoke("settings:setApiKey", apiKey),
  ttsGenerate: (payload) => ipcRenderer.invoke("tts:generate", payload)
});
