"""Interface graphique du client Python (tkinter, déjà inclus dans Python).

Utilisation :
    python translate_gui.py

Utilise translate_client.py (même dossier) et les mêmes variables d'environnement :
TRANSLATOR_URL, TRANSLATOR_USER, TRANSLATOR_PASSWORD.
"""
import threading
import tkinter as tk
from tkinter import ttk

from translate_client import translate


class App(tk.Tk):
    def __init__(self):
        super().__init__()
        self.title("Traducteur Darija - Client Python")
        self.geometry("520x420")

        ttk.Label(self, text="Texte à traduire").pack(anchor="w", padx=12, pady=(12, 2))
        self.source = tk.Text(self, height=6, font=("Segoe UI", 11), wrap="word")
        self.source.pack(fill="x", padx=12)

        self.button = ttk.Button(self, text="Traduire", command=self.on_translate)
        self.button.pack(anchor="w", padx=12, pady=8)

        ttk.Label(self, text="Traduction (darija)").pack(anchor="w", padx=12, pady=(4, 2))
        self.result = tk.Text(self, height=6, font=("Segoe UI", 14), wrap="word", state="disabled")
        self.result.pack(fill="x", padx=12)

        self.status = ttk.Label(self, text="", foreground="#b00020")
        self.status.pack(anchor="w", padx=12, pady=8)

    def on_translate(self):
        text = self.source.get("1.0", "end").strip()
        if not text:
            self.status.config(text="Écris un texte d'abord.")
            return
        self.button.config(state="disabled")
        self.status.config(text="Traduction en cours...", foreground="#202124")
        # L'appel réseau se fait dans un thread pour ne pas bloquer la fenêtre
        threading.Thread(target=self.worker, args=(text,), daemon=True).start()

    def worker(self, text):
        try:
            result, error = translate(text), ""
        except SystemExit as e:      # translate() signale les erreurs avec SystemExit(message)
            result, error = "", str(e.code)
        self.after(0, self.show, result, error)

    def show(self, result, error):
        self.button.config(state="normal")
        self.result.config(state="normal")
        self.result.delete("1.0", "end")
        self.result.insert("1.0", result)
        self.result.config(state="disabled")
        self.status.config(text=error, foreground="#b00020")


if __name__ == "__main__":
    App().mainloop()
