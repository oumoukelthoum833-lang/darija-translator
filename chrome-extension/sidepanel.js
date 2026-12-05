// Logique du panneau latéral : appelle le service REST (POST /api/translate, auth Basic).

const DEFAULT_URL = "http://localhost:8080/api/translate";
const $ = (id) => document.getElementById(id);

const ERREURS = {
  400: "Texte invalide ou vide.",
  401: "Identifiants refusés : vérifie les paramètres du service.",
  502: "Le service d'IA est indisponible.",
  503: "Quota de l'IA dépassé, réessaie dans un instant.",
};

function setStatus(message, isError = false) {
  const el = $("status");
  el.textContent = message;
  el.className = isError ? "error" : "";
}

// ---------- Paramètres (stockés dans le navigateur, jamais dans le code) ----------
async function loadSettings() {
  const s = await chrome.storage.local.get({ url: DEFAULT_URL, user: "", password: "" });
  $("url").value = s.url;
  $("user").value = s.user;
  $("password").value = s.password;
  if (!s.user || !s.password) {
    $("settings").open = true;
    setStatus("Renseigne d'abord l'identifiant et le mot de passe du service.", true);
  }
  return s;
}

$("save").addEventListener("click", async () => {
  await chrome.storage.local.set({
    url: $("url").value.trim() || DEFAULT_URL,
    user: $("user").value.trim(),
    password: $("password").value.trim(),
  });
  setStatus("Paramètres enregistrés.");
});

// ---------- Traduction ----------
function basicHeader(user, password) {
  const bytes = new TextEncoder().encode(`${user}:${password}`);
  let binary = "";
  bytes.forEach((b) => (binary += String.fromCharCode(b)));
  return "Basic " + btoa(binary);
}

// sourceLanguage : facultatif (donné par la voix) ; sinon le service détecte la langue seul
async function translate(sourceLanguage) {
  const text = $("source").value.trim();
  if (!text) {
    setStatus("Écris ou sélectionne un texte d'abord.", true);
    return false;
  }
  const s = await chrome.storage.local.get({ url: DEFAULT_URL, user: "", password: "" });

  const body = { text };
  if (sourceLanguage) body.sourceLanguage = sourceLanguage;

  $("translate").disabled = true;
  setStatus("Traduction en cours...");
  try {
    const response = await fetch(s.url, {
      method: "POST",
      credentials: "omit", // empêche Chrome d'ouvrir sa propre fenêtre « Se connecter »
      headers: {
        "Content-Type": "application/json",
        Authorization: basicHeader(s.user.trim(), s.password.trim()),
      },
      body: JSON.stringify(body),
    });
    if (!response.ok) {
      setStatus(`Erreur ${response.status} : ${ERREURS[response.status] || "erreur du service."}`, true);
      return false;
    }
    const data = await response.json();
    $("result").value = data.translation;
    setStatus("");
    return true;
  } catch (e) {
    setStatus("Service injoignable : est-il démarré sur " + s.url + " ?", true);
    return false;
  } finally {
    $("translate").disabled = false;
  }
}

$("translate").addEventListener("click", async () => {
  const ok = await translate();
  if (ok && $("autospeak").checked) speak();
});

// ---------- Sélection de texte sur la page ----------
async function grabSelection() {
  try {
    const [tab] = await chrome.tabs.query({ active: true, lastFocusedWindow: true });
    const [{ result }] = await chrome.scripting.executeScript({
      target: { tabId: tab.id },
      func: () => window.getSelection().toString(),
    });
    if (result && result.trim()) {
      $("source").value = result.trim();
      return true;
    }
  } catch (e) {
    // page protégée (chrome://...) ou permission absente : on ignore
  }
  return false;
}

$("grab").addEventListener("click", async () => {
  const ok = await grabSelection();
  setStatus(ok ? "" : "Aucun texte sélectionné sur la page.", !ok);
});

// ---------- Texte envoyé par le menu clic droit ----------
async function receive(pending) {
  if (!pending || !pending.text) return;
  $("source").value = pending.text;
  const ok = await translate();
  if (ok && $("autospeak").checked) speak();
}

chrome.storage.onChanged.addListener((changes, area) => {
  if (area === "session" && changes.pending) receive(changes.pending.newValue);
});

// ---------- Lecture à voix haute (text-to-speech) ----------
function speak() {
  const text = $("result").value;
  if (!text) return;
  const utterance = new SpeechSynthesisUtterance(text);
  utterance.lang = "ar-MA"; // le navigateur choisit la voix arabe la plus proche
  speechSynthesis.cancel();
  speechSynthesis.speak(utterance);
}

$("speak").addEventListener("click", speak);

$("copy").addEventListener("click", async () => {
  await navigator.clipboard.writeText($("result").value);
  setStatus("Traduction copiée.");
});

// ---------- Traduction vocale (voice-to-voice) ----------
// Micro -> texte (reconnaissance vocale du navigateur) -> traduction -> lecture à voix haute
let recognition = null;

function resetMic() {
  recognition = null;
  $("mic").textContent = "🎤 Parler";
}

$("mic").addEventListener("click", () => {
  if (recognition) {
    recognition.stop(); // second clic : arrêter l'écoute
    return;
  }
  const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!SpeechRecognition) {
    setStatus("La reconnaissance vocale n'est pas disponible dans ce navigateur.", true);
    return;
  }

  const language = $("lang").value; // "English" ou "French"
  const rec = new SpeechRecognition();
  rec.lang = language === "French" ? "fr-FR" : "en-US";
  rec.interimResults = true;
  rec.continuous = false;

  let finalText = "";
  rec.onresult = (event) => {
    let text = "";
    for (const result of event.results) {
      text += result[0].transcript;
      if (result.isFinal) finalText = text;
    }
    $("source").value = text; // le texte s'écrit pendant que tu parles
  };
  rec.onerror = (event) => {
    if (event.error === "not-allowed" || event.error === "service-not-allowed") {
      setStatus("Autorise le micro dans l'onglet qui vient de s'ouvrir, puis reclique sur Parler.", true);
      chrome.tabs.create({ url: chrome.runtime.getURL("permission.html") });
    } else if (event.error === "no-speech") {
      setStatus("Je n'ai rien entendu, réessaie.", true);
    } else if (event.error !== "aborted") {
      setStatus("Erreur du micro : " + event.error, true);
    }
  };
  rec.onend = async () => {
    resetMic();
    if (finalText.trim()) {
      $("source").value = finalText.trim();
      const ok = await translate(language);
      if (ok) speak(); // voice-to-voice : la traduction est lue tout de suite
    }
  };

  recognition = rec;
  $("mic").textContent = "⏹ Arrêter";
  setStatus("Je t'écoute...");
  rec.start();
});

// ---------- Démarrage ----------
(async () => {
  await loadSettings();
  // Si le panneau vient d'être ouvert par le clic droit, le texte est déjà en attente
  const { pending } = await chrome.storage.session.get("pending");
  if (pending && Date.now() - pending.ts < 5000) {
    receive(pending);
  } else {
    // Ouverture par l'icône : on reprend la sélection de la page, s'il y en a une
    if (await grabSelection()) translate();
  }
})();
