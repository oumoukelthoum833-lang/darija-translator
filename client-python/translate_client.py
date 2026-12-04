"""Client Python du service REST de traduction vers la darija.

Utilisation :
    python translate_client.py "How are you my friend?"
    python translate_client.py "Hello" --source English

Variables d'environnement (facultatives, valeurs par défaut entre parenthèses) :
    TRANSLATOR_URL       (http://localhost:8080/api/translate)
    TRANSLATOR_USER      (admin)
    TRANSLATOR_PASSWORD  (monmotdepasse)

Aucune bibliothèque à installer : uniquement la bibliothèque standard de Python.
"""
import argparse
import base64
import json
import os
import sys
import urllib.error
import urllib.request

URL = os.environ.get("TRANSLATOR_URL", "http://localhost:8080/api/translate")
USER = os.environ.get("TRANSLATOR_USER", "admin")
PASSWORD = os.environ.get("TRANSLATOR_PASSWORD", "monmotdepasse")


def translate(text, source=None):
    """Envoie le texte au service (POST JSON + authentification Basic) et renvoie la traduction."""
    body = {"text": text}
    if source:
        body["sourceLanguage"] = source

    token = base64.b64encode(f"{USER}:{PASSWORD}".encode("utf-8")).decode("ascii")
    request = urllib.request.Request(
        URL,
        data=json.dumps(body).encode("utf-8"),
        headers={
            "Content-Type": "application/json",
            "Accept": "application/json",
            "Authorization": f"Basic {token}",
        },
        method="POST",
    )
    try:
        with urllib.request.urlopen(request, timeout=40) as response:
            return json.loads(response.read().decode("utf-8"))["translation"]
    except urllib.error.HTTPError as e:
        try:
            message = json.loads(e.read().decode("utf-8")).get("error", "")
        except ValueError:
            message = ""
        explications = {
            400: "requête invalide",
            401: "identifiants refusés (vérifie TRANSLATOR_USER / TRANSLATOR_PASSWORD)",
            502: "le service d'IA est indisponible",
            503: "quota de l'IA dépassé, réessaie dans un instant",
        }
        raise SystemExit(f"Erreur {e.code} : {explications.get(e.code, 'erreur')} - {message}")
    except urllib.error.URLError:
        raise SystemExit(f"Impossible de joindre {URL} : le service est-il démarré ?")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description="Traduit un texte vers la darija")
    parser.add_argument("text", help="texte à traduire")
    parser.add_argument("--source", help="langue source (facultatif)")
    args = parser.parse_args()

    result = translate(args.text, args.source)
    # Écriture en UTF-8 pour que l'arabe s'affiche correctement
    sys.stdout.buffer.write((result + "\n").encode("utf-8"))
