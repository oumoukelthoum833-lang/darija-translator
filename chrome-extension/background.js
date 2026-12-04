// Service worker (Manifest V3) : crée le menu clic droit et ouvre le panneau latéral.

const MENU_ID = "translate-darija";

chrome.runtime.onInstalled.addListener(() => {
  // Menu clic droit, visible seulement quand du texte est sélectionné
  chrome.contextMenus.create({
    id: MENU_ID,
    title: "Traduire en darija",
    contexts: ["selection"],
  });

  // Un clic sur l'icône de l'extension ouvre le panneau latéral
  chrome.sidePanel.setPanelBehavior({ openPanelOnActionClick: true });
});

chrome.contextMenus.onClicked.addListener((info, tab) => {
  if (info.menuItemId !== MENU_ID) return;

  // Ouvrir le panneau (doit être appelé directement dans le geste de l'utilisateur)
  chrome.sidePanel.open({ tabId: tab.id });

  // Transmettre le texte sélectionné au panneau (il l'écoute via storage.onChanged)
  chrome.storage.session.set({ pending: { text: info.selectionText, ts: Date.now() } });
});
