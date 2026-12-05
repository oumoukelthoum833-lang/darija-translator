// Page ouverte une seule fois pour demander l'autorisation du micro à Chrome.
// (Le panneau latéral ne peut pas toujours afficher cette demande lui-même.)
document.getElementById("allow").addEventListener("click", async () => {
  const message = document.getElementById("message");
  try {
    const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    stream.getTracks().forEach((track) => track.stop()); // on libère le micro tout de suite
    message.textContent = "Micro autorisé ! Tu peux fermer cet onglet et cliquer sur Parler dans le panneau.";
  } catch (e) {
    message.textContent = "Autorisation refusée. Clique sur l'icône du cadenas dans la barre d'adresse pour autoriser le micro.";
  }
});
