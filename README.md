# Darija Translator : service REST de traduction vers la darija (LLM)

Mini projet 2 du module **Échange de données et interopérabilité** (M1 Web Intelligence & Data Science), encadré par le Pr. El Habib Nfaoui.

Un service web RESTful en **Java (Jakarta RESTful Web Services / Jersey)** traduit un texte (anglais, français...) vers la **darija marocaine** grâce à un **LLM (Google Gemini)**. Le service est sécurisé par une **authentification Basic** et consommé par plusieurs clients : une **extension Chrome**, une application **PHP**, une application **Python** et une application mobile **React Native**.

## Sommaire
1. [Architecture](#1-architecture)
2. [Technologies](#2-technologies)
3. [Structure du dépôt](#3-structure-du-dépôt)
4. [Prérequis](#4-prérequis)
5. [Configuration](#5-configuration)
6. [Lancer le service REST](#6-lancer-le-service-rest)
7. [API du service](#7-api-du-service)
8. [Les clients](#8-les-clients)
9. [Diagrammes UML](#9-diagrammes-uml)
10. [Fonctionnalités optionnelles réalisées](#10-fonctionnalités-optionnelles-réalisées)
11. [Difficultés rencontrées](#11-difficultés-rencontrées)
12. [Limites et améliorations possibles](#12-limites-et-améliorations-possibles)
13. [Avancement](#13-avancement)
14. [Auteur](#14-auteur)

## 1. Architecture

```
 Extension Chrome ─┐
 Client PHP ───────┤
 Client Python ────┼──  HTTP / JSON + Basic  ──►  Service REST Java  ──  HTTPS  ──►  API Gemini (LLM)
 App React Native ─┘                              (Jersey + Grizzly, :8080)
```

Le service est le seul composant qui connaît la clé de l'API Gemini : les clients ne reçoivent jamais ce secret. Il vérifie l'authentification, valide le texte, appelle le LLM avec une consigne spécialisée en darija, puis renvoie une réponse JSON ou une erreur HTTP claire.

Le service tourne en **mode autonome** avec un **serveur embarqué (Grizzly)** : aucun serveur d'applications n'est nécessaire.

## 2. Technologies

| Partie | Technologie |
|---|---|
| Service REST | Java 17+, Jakarta RESTful Web Services (`jakarta.ws.rs`), Jersey 3.1, Grizzly (serveur embarqué), Jackson (JSON), Maven |
| LLM | Google Gemini (API `generateContent`, tarif gratuit via Google AI Studio) |
| Sécurité | Authentification HTTP Basic (filtre JAX-RS `ContainerRequestFilter`) |
| Extension Chrome | Manifest V3, `chrome.sidePanel`, `chrome.contextMenus`, Web Speech API |
| Client PHP | PHP 8 (page web et ligne de commande) |
| Client Python | Python 3 (bibliothèque standard, `tkinter` pour la fenêtre) |
| Mobile | React Native avec Expo |

**Pourquoi Gemini ?** C'est le modèle proposé par le sujet, et il dispose d'un quota gratuit sans carte bancaire.

## 3. Structure du dépôt

```
darija-translator/
├── translator-service/     Service REST Java (projet Maven)
├── chrome-extension/       Extension Chrome (Manifest V3)
├── client-python/          Client Python (ligne de commande et fenêtre)
├── client-php/             Client PHP (ligne de commande et page web)
├── mobile-react-native/    Application mobile (Expo)
├── docs/                   Diagrammes UML (images)
└── README.md
```

## 4. Prérequis

- **JDK 17 ou plus** et **Maven 3.9+** (testé avec Temurin 25)
- **Python 3** (avec `tkinter`, inclus sur Windows)
- **PHP 8** (par exemple celui de XAMPP)
- **Google Chrome**
- **Node.js** et l'application **Expo Go** sur le téléphone (pour le mobile)
- Une **clé d'API Gemini** : [Google AI Studio](https://aistudio.google.com/)

## 5. Configuration

Tous les secrets passent par des **variables d'environnement**. Aucune clé ni aucun mot de passe n'est écrit dans le code ou dans le dépôt.

| Variable | Rôle | Par défaut |
|---|---|---|
| `TRANSLATOR_USER` | Identifiant exigé par le service | obligatoire |
| `TRANSLATOR_PASSWORD` | Mot de passe exigé par le service | obligatoire |
| `GEMINI_API_KEY` | Clé de l'API Gemini | obligatoire (sauf mode simulation) |
| `GEMINI_MODEL` | Modèle Gemini utilisé | `gemini-flash-lite-latest` |
| `GEMINI_BASE_URL` | Adresse de l'API Gemini | `https://generativelanguage.googleapis.com` |
| `TRANSLATOR_MOCK` | `true` : mode simulation, sans appeler l'IA | `false` |
| `HOST` | Interface d'écoute (`0.0.0.0` pour le réseau) | `localhost` |
| `PORT` | Port d'écoute | `8080` |

Le service **refuse de démarrer** sans identifiant et mot de passe : il ne peut pas être ouvert à tout le monde par erreur.

## 6. Lancer le service REST

**Windows (cmd)**, une commande à la fois :

```
cd translator-service
set "TRANSLATOR_USER=mon_identifiant"
set "TRANSLATOR_PASSWORD=mon_mot_de_passe"
set "GEMINI_API_KEY=ma_cle_gemini"
set "GEMINI_MODEL=gemini-flash-lite-latest"
mvn compile exec:java
```

**Linux / macOS** : remplacer `set "X=Y"` par `export X=Y`.

Le message `Service démarré : http://localhost:8080/api/translate` confirme le démarrage. Pour tester **sans appeler l'IA**, ajouter `set "TRANSLATOR_MOCK=true"` : le service renvoie alors `[MOCK] <texte>`.

### Tester avec cURL

```
# 1. Sans identifiants : 401 Unauthorized
curl.exe -i "http://localhost:8080/api/translate?text=Hello"

# 2. Avec identifiants : 200 et la traduction
curl.exe -s -u mon_identifiant:mon_mot_de_passe -X POST -H "Content-Type: application/json" -d "{\"text\":\"How are you my friend?\"}" http://localhost:8080/api/translate

# 3. Texte vide : 400 Bad Request
curl.exe -i -u mon_identifiant:mon_mot_de_passe -X POST -H "Content-Type: application/json" -d "{\"text\":\"\"}" http://localhost:8080/api/translate
```

Sous Windows, cmd n'affiche pas correctement l'arabe : rediriger la réponse vers un fichier (`-o reponse.json`) et l'ouvrir dans le Bloc-notes.

## 7. API du service

**Point d'entrée** : `http://localhost:8080/api/translate` (classe `TranslatorResource`, méthode `translate()`).

### `POST /api/translate`

En-têtes : `Content-Type: application/json` et `Authorization: Basic base64(identifiant:motdepasse)`.

Corps :
```json
{ "text": "How are you my friend?", "sourceLanguage": "English" }
```
`sourceLanguage` est facultatif : sans lui, la langue est détectée automatiquement. Le texte est limité à 2000 caractères.

Réponse `200 OK` :
```json
{ "translation": "لاباس عليك أصاحبي؟", "model": "gemini-flash-lite-latest" }
```

### `GET /api/translate?text=...&source=...`
Équivalent en lecture, pratique pour un test rapide (l'authentification reste obligatoire).

### Codes de réponse

| Code | Signification |
|---|---|
| 200 | Traduction réussie |
| 400 | Texte absent, vide ou trop long |
| 401 | Identifiants absents ou incorrects (`WWW-Authenticate: Basic`) |
| 502 | Le fournisseur d'IA est indisponible ou a renvoyé une erreur |
| 503 | Quota gratuit de l'IA dépassé : réessayer dans un instant |

Les erreurs ont toujours le format `{ "error": "message" }`.

### Sécurité
- Authentification Basic vérifiée par un filtre (`BasicAuthFilter`) avant toute traduction.
- Comparaison des identifiants en **temps constant** (`MessageDigest.isEqual`).
- Aucun secret dans le code : variables d'environnement uniquement.
- Les détails des erreurs du fournisseur ne sont jamais renvoyés au client.

## 8. Les clients

Le service doit être lancé avant d'utiliser un client.

### Extension Chrome (`chrome-extension/`)
1. Ouvrir `chrome://extensions`, activer le **Mode développeur**.
2. **Charger l'extension non empaquetée** et choisir le dossier `chrome-extension`.
3. Cliquer sur l'icône de l'extension : le **panneau latéral** s'ouvre. Dans « Paramètres du service », saisir l'identifiant et le mot de passe puis **Enregistrer** (ils restent dans le navigateur).

Fonctions :
- **Panneau latéral** (`chrome.sidePanel`) : zone de texte et bouton Traduire.
- **Menu clic droit** : sélectionner un texte sur une page puis **Traduire en darija** ; le panneau s'ouvre et le texte est **copié et traduit automatiquement**.
- **Traduction vocale** : bouton 🎤 (reconnaissance vocale du navigateur, anglais ou français) puis traduction puis lecture à voix haute.
- **Lecture à voix haute** de la traduction (bouton Écouter ou lecture automatique).

### Client Python (`client-python/`)
```
set "TRANSLATOR_USER=mon_identifiant"
set "TRANSLATOR_PASSWORD=mon_mot_de_passe"
cd client-python
python translate_client.py "How are you my friend?"
python translate_gui.py
```
`translate_client.py` est le client en ligne de commande (aucune bibliothèque à installer) ; `translate_gui.py` ouvre une fenêtre `tkinter`.

### Client PHP (`client-php/`)
```
set "TRANSLATOR_USER=mon_identifiant"
set "TRANSLATOR_PASSWORD=mon_mot_de_passe"
cd client-php
php translate_client.php "How are you my friend?"
php -S localhost:8000
```
`translate_client.php` est le client en ligne de commande ; `index.php` est une **page web** (formulaire) à ouvrir sur `http://localhost:8000`.

### Application mobile React Native (`mobile-react-native/`)
```
cd mobile-react-native
npm install
npx expo start
```
Ouvrir **Expo Go** sur le téléphone et scanner le QR code. Dans « Paramètres du service » de l'application, saisir l'adresse du service, l'identifiant et le mot de passe.

Pour que le téléphone joigne le PC :
- **Wi-Fi** : lancer le service avec `HOST=0.0.0.0`, autoriser les ports 8080 et 8081 dans le pare-feu, et utiliser l'adresse IP du PC : `http://IP_DU_PC:8080/api/translate`.
- **USB (méthode fiable)** : activer le débogage USB, brancher le téléphone, puis `adb reverse tcp:8081 tcp:8081` et `adb reverse tcp:8080 tcp:8080`. L'adresse du service devient `http://localhost:8080/api/translate`.

### Captures d'écran

**Extension Chrome** (panneau latéral)

![Extension Chrome](docs/screenshots/extension.png)

**Client PHP** (page web)

![Client PHP](docs/screenshots/php.png)

**Client Python** (fenêtre)

![Client Python](docs/screenshots/python.png)

**Application mobile React Native**

![Application mobile](docs/screenshots/mobile.jpg)

**Test cURL** (401 sans identifiants, 200 avec identifiants)

![Test cURL](docs/screenshots/curl.png)

## 9. Diagrammes UML

**Diagramme de classes** : structure du service Java.

![Diagramme de classes](docs/class-diagram.png)

**Diagramme de déploiement** : le serveur, les clients et le LLM.

![Diagramme de déploiement](docs/deployment-diagram.png)

**Diagramme de séquence** : une requête de traduction, avec les cas d'erreur.

![Diagramme de séquence](docs/sequence-diagram.png)

**Diagramme de cas d'utilisation**

![Diagramme de cas d'utilisation](docs/usecase-diagram.png)

## 10. Fonctionnalités optionnelles réalisées

| Option du sujet | Réalisation |
|---|---|
| Traduction vocale (voice-to-voice) | Bouton micro de l'extension Chrome : reconnaissance vocale, traduction, lecture |
| Lecture à voix haute | Bouton Écouter et lecture automatique (synthèse vocale du navigateur) |
| Conteneur embarqué | Serveur Grizzly intégré : le service est autonome, sans serveur d'applications |
| Diagrammes optionnels | Cas d'utilisation et séquence |
| LLM local | Non réalisé |

## 11. Difficultés rencontrées

- **Qualité de la darija** : un premier prompt donnait de l'arabe standard et transformait les prénoms. La consigne envoyée à Gemini impose maintenant la darija parlée, du vocabulaire marocain, des exemples, et l'écriture des noms propres en lettres arabes.
- **Quota gratuit de l'IA** : un dépassement (HTTP 429) est converti par un `ExceptionMapper` en réponse `503` claire pour les clients.
- **Authentification dans Chrome** : sans précaution, une réponse 401 ouvre la fenêtre de connexion du navigateur. L'extension envoie donc son propre en-tête Basic avec `credentials: "omit"`.
- **Accès du téléphone au service** : le Wi-Fi et le pare-feu bloquaient la connexion ; la solution fiable a été le transfert de ports par USB (`adb reverse`).
- **Variables d'environnement** : elles sont propres à chaque fenêtre de commande, d'où des erreurs 401 tant que le client n'avait pas les mêmes identifiants que le service.

## 12. Limites et améliorations possibles

- L'authentification Basic transmet les identifiants en clair sur HTTP : en production, utiliser **HTTPS**.
- Un filtre JAX-RS a été choisi pour l'authentification Basic ; la spécification Jakarta Authentication complète est surtout destinée aux serveurs d'applications (voir la remarque au professeur).
- Pas de tests automatisés (JUnit) : les tests ont été faits avec cURL et avec chaque client.
- Pas de limitation du nombre de requêtes ni de cache des traductions.
- Piste : déploiement avec un LLM local (par exemple Ollama) pour fonctionner sans Internet.

## 13. Avancement

| Élément | État |
|---|---|
| Service REST Java (`TranslatorResource`) | ✅ |
| Appel à Gemini (LLM) | ✅ |
| Authentification Basic | ✅ |
| Tests cURL | ✅ |
| Extension Chrome (Manifest V3, panneau latéral, clic droit) | ✅ |
| Clients PHP et Python | ✅ |
| Application React Native | ✅ |
| Traduction vocale et lecture à voix haute | ✅ |
| UML (classes, déploiement, séquence, cas d'utilisation) | ✅ |
| Vidéo de démonstration | ⬜ |

## 14. Auteur

**Oumoukelthoum**, M1 Web Intelligence & Data Science, Faculté des Sciences Dhar El Mehraz, Université Sidi Mohamed Ben Abdellah (Fès).
Module : Échange de données et interopérabilité. Encadrant : Pr. El Habib Nfaoui.

Vidéo de démonstration : *(lien à ajouter)*
