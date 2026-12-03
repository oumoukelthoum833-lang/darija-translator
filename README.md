# Darija Translator : service REST de traduction propulsé par un LLM

Mini-projet 2 du module **Échange de données et interopérabilité** (M1 Web Intelligence et Science des Données).
Encadrant : Pr. El Habib Nfaoui.

## Description

Ce projet met en place un **service web RESTful** qui traduit un texte d'une langue source (par exemple l'anglais) vers la **darija** (arabe dialectal marocain). La traduction est réalisée par un **LLM** (Large Language Model), ici Google Gemini.

Le service expose une ressource `TranslatorResource` dont la méthode métier `translate()` reçoit un texte et renvoie sa traduction. Plusieurs clients, écrits dans des langages différents, consomment ce même service : c'est l'illustration de l'**interopérabilité**.

## Architecture

```
 Clients                              Serveur                            Fournisseur d'IA
┌────────────────────┐  texte       ┌───────────────────────┐  texte   ┌────────────────┐
│ Extension Chrome   │ ───────────► │  Service REST (Java)  │ ───────► │  Gemini (LLM)  │
│ Client Python      │  + Basic     │  TranslatorResource   │          │                │
│ Client PHP         │  Auth        │  translate()          │ ◄─────── │                │
│ App React Native   │ ◄─────────── │  Filtre d'auth Basic  │ traduction└────────────────┘
└────────────────────┘ traduction   └───────────────────────┘
```

## Technologies

| Partie | Technologie |
|---|---|
| Service REST | Java, Jakarta RESTful Web Services, Jersey, Maven |
| Sécurité | Authentification Basic |
| IA | Google Gemini (API gratuite) |
| Client web | Extension Chrome (Manifest V3, `chrome.sidePanel`) |
| Autres clients | Python, PHP, React Native |

## Structure du dépôt

```
darija-translator/
├── translator-service/     Service REST (projet Maven)
├── chrome-extension/       Extension Chrome (Manifest V3)
├── client-python/          Client Python
├── client-php/             Client PHP
├── mobile-react-native/    Application mobile
├── docs/                   Schémas UML
└── README.md
```

## Avancement

| Partie | Statut |
|---|---|
| Service REST Java | ⬜ à faire |
| Intégration de Gemini | ⬜ à faire |
| Authentification Basic | ⬜ à faire |
| Client Python | ⬜ à faire |
| Client PHP | ⬜ à faire |
| Extension Chrome | ⬜ à faire |
| Application React Native | ⬜ à faire |
| Schémas UML | ⬜ à faire |
| Vidéo de démonstration | ⬜ à faire |

## Prérequis

- Java 17 ou plus récent, Maven
- Node.js (extension et application mobile)
- Python 3 et PHP (clients)
- Une clé d'API Gemini (Google AI Studio)

## Configuration

Les informations sensibles ne sont **jamais** écrites dans le code ni dans le dépôt. Elles sont lues dans des **variables d'environnement** :

| Variable | Rôle |
|---|---|
| `GEMINI_API_KEY` | Clé d'API Gemini |
| `GEMINI_MODEL` | Nom du modèle Gemini utilisé |
| `TRANSLATOR_USER` | Identifiant de l'authentification Basic |
| `TRANSLATOR_PASSWORD` | Mot de passe de l'authentification Basic |

## Lancer le service

*À compléter une fois le service terminé (commandes Maven, port, exemple d'appel).*

## API

*À compléter une fois le service terminé (adresse, méthode, format de la requête et de la réponse, codes HTTP).*

## Sécurité

Le service est protégé par une **authentification Basic** : chaque requête doit contenir l'en-tête `Authorization: Basic <identifiant:mot de passe encodé en Base64>`. Sans identifiants valides, le service répond **401 Unauthorized**.

## Schémas UML

*À compléter : diagramme de classes et diagramme de déploiement dans le dossier `docs/`.*

## Démonstration

*Lien de la vidéo de démonstration (5 minutes) : à ajouter.*

## Auteur

*Ton nom, M1 Web Intelligence et Science des Données.*