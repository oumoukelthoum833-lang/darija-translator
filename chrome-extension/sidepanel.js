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
    user: $("user").value,
    password: $("password").value,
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

async function translate() {
  const text = $("source").value.trim();
  if (!text) {
    setStatus("Écris ou sélectionne un texte d'abord.", true);
    return;
  }
  const s = await chrome.storage.local.get({ url: DEFAULT_URL, user: "", password: "" });

  $("translate").disabled = true;
  setStatus("Traduction en cours...");
  try {
    const response = await fetch(s.url, {
      method: "POST",
      credentials: "omit", // empêche Chrome d'ouvrir sa propre fenêtre « Se connecter »
      headers: {
        "Content-Type": "application/json",
        Authorization: basicHeader(s.user, s.password),
      },
      body: JSON.stringify({ text }),
    });
    if (!response.ok) {
      setStatus(`Erreur ${response.status} : ${ERREURS[response.status] || "erreur du service."}`, true);
      return;
    }
    const data = await response.json();
    $("result").value = data.translation;
    setStatus("");
  } catch (e) {
    setStatus("Service injoignable : est-il démarré sur " + s.url + " ?", true);
  } finally {
    $("translate").disabled = false;
  }
}

$("translate").addEventListener("click", translate);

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
function receive(pending) {
  if (!pending || !pending.text) return;
  $("source").value = pending.text;
  translate();
}

chrome.storage.onChanged.addListener((changes, area) => {
  if (area === "session" && changes.pending) receive(changes.pending.newValue);
});

// ---------- Lecture à voix haute (bonus) ----------
$("speak").addEventListener("click", () => {
  const text = $("result").value;
  if (!text) return;
  const utterance = new SpeechSynthesisUtterance(text);
  utterance.lang = "ar-MA"; // si la voix n'existe pas, le navigateur choisit une voix arabe
  speechSynthesis.cancel();
  speechSynthesis.speak(utterance);
});

$("copy").addEventListener("click", async () => {
  await navigator.clipboard.writeText($("result").value);
  setStatus("Traduction copiée.");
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
