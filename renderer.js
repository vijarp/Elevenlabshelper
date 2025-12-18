const $ = (id) => document.getElementById(id);

const tabs = document.querySelectorAll(".tab");
const tabGenerate = $("tab-generate");
const tabSettings = $("tab-settings");

function setTab(name) {
  tabs.forEach(t => t.classList.toggle("active", t.dataset.tab === name));
  tabGenerate.classList.toggle("hidden", name !== "generate");
  tabSettings.classList.toggle("hidden", name !== "settings");
}

tabs.forEach(t => t.addEventListener("click", () => setTab(t.dataset.tab)));

function setStatus(msg, isError = false) {
  const el = $("status");
  el.textContent = msg || "";
  el.classList.toggle("error", !!isError);
}

function getPlainTextFromEditor() {
  // Converts rich text contenteditable to plain text
  return $("editor").innerText.replace(/\u00A0/g, " ").trim();
}

async function init() {
  const s = await window.api.settingsGet();
  $("savedApiKey").value = s.apiKey || "";
}

$("saveKeyBtn").addEventListener("click", async () => {
  const key = ($("savedApiKey").value || "").trim();
  await window.api.settingsSetApiKey(key);
  setStatus("Saved API key ✅");
  setTimeout(() => setStatus(""), 1200);
});

$("generateBtn").addEventListener("click", async () => {
  try {
    $("generateBtn").disabled = true;
    setStatus("Generating...");

    const payload = {
      text: getPlainTextFromEditor(),
      voiceId: $("voiceId").value,
      apiKey: $("apiKey").value // optional if saved in settings
    };

    const res = await window.api.ttsGenerate(payload);

    if (!res.ok) {
      setStatus(res.error || "Failed.", true);
      return;
    }

    setStatus(`Saved ✅ ${res.filePath}`);
  } catch (e) {
    setStatus(e?.message || String(e), true);
  } finally {
    $("generateBtn").disabled = false;
  }
});

init();
