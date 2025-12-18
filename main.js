const { app, BrowserWindow, ipcMain, dialog } = require("electron");
const path = require("path");
const Store = require("electron-store").default;
const fs = require("fs");

const store = new Store({ name: "settings" });

function createWindow() {
  const win = new BrowserWindow({
    width: 980,
    height: 720,
    backgroundColor: "#000000",
    webPreferences: {
      preload: path.join(__dirname, "preload.js"),
      contextIsolation: true,
      nodeIntegration: false
    }
  });

  win.loadFile("index.html");
}

app.whenReady().then(createWindow);

app.on("window-all-closed", () => {
  if (process.platform !== "darwin") app.quit();
});

ipcMain.handle("settings:get", () => {
  return {
    apiKey: store.get("elevenlabs_api_key", "")
  };
});

ipcMain.handle("settings:setApiKey", (_event, apiKey) => {
  store.set("elevenlabs_api_key", apiKey || "");
  return { ok: true };
});

ipcMain.handle("tts:generate", async (_event, payload) => {
  const { text, voiceId, apiKey: apiKeyFromUI } = payload || {};
  const apiKey = (apiKeyFromUI || store.get("elevenlabs_api_key", "") || "").trim();
  const vId = (voiceId || "").trim();
  const t = (text || "").trim();

  if (!apiKey) return { ok: false, error: "Missing ElevenLabs API key." };
  if (!vId) return { ok: false, error: "Missing Voice ID." };
  if (!t) return { ok: false, error: "Text is empty." };

  const save = await dialog.showSaveDialog({
    title: "Save MP3",
    defaultPath: "voice.mp3",
    filters: [{ name: "MP3 Audio", extensions: ["mp3"] }]
  });

  if (save.canceled || !save.filePath) return { ok: false, error: "Save canceled." };

  try {
    // ElevenLabs API (v1) - returns audio/mpeg
    const url = `https://api.elevenlabs.io/v1/text-to-speech/${encodeURIComponent(vId)}`;

    const res = await fetch(url, {
      method: "POST",
      headers: {
        "xi-api-key": apiKey,
        "Content-Type": "application/json",
        "Accept": "audio/mpeg"
      },
      body: JSON.stringify({
        text: t,
        model_id: "eleven_v3",
        voice_settings: {
          stability: 0.5,
          similarity_boost: 0.75
        }
      })
    });

    if (!res.ok) {
      const errText = await res.text().catch(() => "");
      return { ok: false, error: `ElevenLabs error: ${res.status} ${res.statusText}\n${errText}` };
    }

    const arrayBuffer = await res.arrayBuffer();
    fs.writeFileSync(save.filePath, Buffer.from(arrayBuffer));
    return { ok: true, filePath: save.filePath };
  } catch (e) {
    return { ok: false, error: e?.message || String(e) };
  }
});
