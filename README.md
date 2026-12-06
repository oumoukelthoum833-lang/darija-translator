# Darija Translator: a REST service translating into Moroccan Darija (LLM)

**Demo video:** [Watch the demo](https://drive.google.com/file/d/1T94kJFES9_fFZJob0yvlGDjsMJFknPdj/view)

Mini Project 2 of the module **Data Exchange and Interoperability** (M1 Web Intelligence & Data Science), supervised by Pr. El Habib Nfaoui.

A RESTful web service written in **Java (Jakarta RESTful Web Services / Jersey)** translates a text (English, French...) into **Moroccan Darija** using an **LLM (Google Gemini)**. The service is protected with **Basic authentication** and is consumed by several clients: a **Chrome extension**, a **PHP** application, a **Python** application and a **React Native** mobile application.

## Table of contents
1. [Architecture](#1-architecture)
2. [Technologies](#2-technologies)
3. [Repository structure](#3-repository-structure)
4. [Prerequisites](#4-prerequisites)
5. [Configuration](#5-configuration)
6. [Running the REST service](#6-running-the-rest-service)
7. [Service API](#7-service-api)
8. [Clients](#8-clients)
9. [UML diagrams](#9-uml-diagrams)
10. [Optional features implemented](#10-optional-features-implemented)
11. [Difficulties encountered](#11-difficulties-encountered)
12. [Limitations and possible improvements](#12-limitations-and-possible-improvements)
13. [Progress](#13-progress)
14. [Author](#14-author)

## 1. Architecture

```
 Chrome extension ─┐
 PHP client ───────┤
 Python client ────┼──  HTTP / JSON + Basic  ──►  Java REST service  ──  HTTPS  ──►  Gemini API (LLM)
 React Native app ─┘                              (Jersey + Grizzly, :8080)
```

The service is the only component that knows the Gemini API key: clients never receive this secret. It checks authentication, validates the text, calls the LLM with a prompt specialized in Darija, then returns a JSON response or a clear HTTP error.

The service runs in **standalone mode** with an **embedded server (Grizzly)**: no application server is required.

## 2. Technologies

| Part | Technology |
|---|---|
| REST service | Java 17+, Jakarta RESTful Web Services (`jakarta.ws.rs`), Jersey 3.1, Grizzly (embedded server), Jackson (JSON), Maven |
| LLM | Google Gemini (`generateContent` API, free tier through Google AI Studio) |
| Security | HTTP Basic authentication (JAX-RS `ContainerRequestFilter`) |
| Chrome extension | Manifest V3, `chrome.sidePanel`, `chrome.contextMenus`, Web Speech API |
| PHP client | PHP 8 (web page and command line) |
| Python client | Python 3 (standard library, `tkinter` for the window) |
| Mobile | React Native with Expo |

**Why Gemini?** It is the model suggested by the assignment, and it has a free quota that needs no credit card.

## 3. Repository structure

```
darija-translator/
├── translator-service/     Java REST service (Maven project)
├── chrome-extension/       Chrome extension (Manifest V3)
├── client-python/          Python client (command line and window)
├── client-php/             PHP client (command line and web page)
├── mobile-react-native/    Mobile application (Expo)
├── docs/                   UML diagrams (images)
└── README.md
```

## 4. Prerequisites

- **JDK 17 or later** and **Maven 3.9+** (tested with Temurin 25)
- **Python 3** (with `tkinter`, included on Windows)
- **PHP 8** (for example the one shipped with XAMPP)
- **Google Chrome**
- **Node.js** and the **Expo Go** app on the phone (for the mobile client)
- A **Gemini API key**: [Google AI Studio](https://aistudio.google.com/)

## 5. Configuration

All secrets are passed through **environment variables**. No key or password is written in the code or in the repository.

| Variable | Purpose | Default |
|---|---|---|
| `TRANSLATOR_USER` | Username required by the service | required |
| `TRANSLATOR_PASSWORD` | Password required by the service | required |
| `GEMINI_API_KEY` | Gemini API key | required (except in mock mode) |
| `GEMINI_MODEL` | Gemini model used | `gemini-flash-lite-latest` |
| `GEMINI_BASE_URL` | Gemini API address | `https://generativelanguage.googleapis.com` |
| `TRANSLATOR_MOCK` | `true`: mock mode, the LLM is not called | `false` |
| `HOST` | Listening interface (`0.0.0.0` for the network) | `localhost` |
| `PORT` | Listening port | `8080` |

The service **refuses to start** without a username and password, so it cannot be left open to everyone by mistake.

## 6. Running the REST service

**Windows (cmd)**, one command at a time:

```
cd translator-service
set "TRANSLATOR_USER=my_username"
set "TRANSLATOR_PASSWORD=my_password"
set "GEMINI_API_KEY=my_gemini_key"
set "GEMINI_MODEL=gemini-flash-lite-latest"
mvn compile exec:java
```

**Linux / macOS**: replace `set "X=Y"` with `export X=Y`.

The startup message (`Service démarré : http://localhost:8080/api/translate`) confirms that the service is running. To test **without calling the LLM**, add `set "TRANSLATOR_MOCK=true"`: the service then returns `[MOCK] <text>`.

### Testing with cURL

```
# 1. Without credentials: 401 Unauthorized
curl.exe -i "http://localhost:8080/api/translate?text=Hello"

# 2. With credentials: 200 and the translation
curl.exe -s -u my_username:my_password -X POST -H "Content-Type: application/json" -d "{\"text\":\"How are you my friend?\"}" http://localhost:8080/api/translate

# 3. Empty text: 400 Bad Request
curl.exe -i -u my_username:my_password -X POST -H "Content-Type: application/json" -d "{\"text\":\"\"}" http://localhost:8080/api/translate
```

On Windows, cmd does not display Arabic correctly: redirect the response to a file (`-o reponse.json`) and open it in Notepad.

## 7. Service API

**Endpoint**: `http://localhost:8080/api/translate` (class `TranslatorResource`, method `translate()`).

### `POST /api/translate`

Headers: `Content-Type: application/json` and `Authorization: Basic base64(username:password)`.

Body:
```json
{ "text": "How are you my friend?", "sourceLanguage": "English" }
```
`sourceLanguage` is optional: without it, the language is detected automatically. The text is limited to 2000 characters.

Response `200 OK`:
```json
{ "translation": "لاباس عليك أصاحبي؟", "model": "gemini-flash-lite-latest" }
```

### `GET /api/translate?text=...&source=...`
Read-only equivalent, handy for a quick test (authentication is still required).

### Response codes

| Code | Meaning |
|---|---|
| 200 | Translation succeeded |
| 400 | Text missing, empty or too long |
| 401 | Credentials missing or incorrect (`WWW-Authenticate: Basic`) |
| 502 | The AI provider is unavailable or returned an error |
| 503 | Free AI quota exceeded: try again in a moment |

Errors always use the format `{ "error": "message" }`.

### Security
- Basic authentication checked by a filter (`BasicAuthFilter`) before any translation.
- Credentials compared in **constant time** (`MessageDigest.isEqual`).
- No secret in the code: environment variables only.
- The provider's error details are never returned to the client.

## 8. Clients

The service must be started before using a client.

### Chrome extension (`chrome-extension/`)
1. Open `chrome://extensions` and enable **Developer mode**.
2. **Load unpacked** and choose the `chrome-extension` folder.
3. Click the extension icon: the **side panel** opens. In "Service settings", enter the username and password, then **Save** (they stay in the browser).

Features:
- **Side panel** (`chrome.sidePanel`): text area and Translate button.
- **Right-click menu**: select a text on a page, then **Traduire en darija**; the panel opens and the text is **copied and translated automatically**.
- **Voice translation**: 🎤 button (browser speech recognition, English or French), then translation, then read aloud.
- **Read aloud** of the translation (Listen button or automatic playback).

### Python client (`client-python/`)
```
set "TRANSLATOR_USER=my_username"
set "TRANSLATOR_PASSWORD=my_password"
cd client-python
python translate_client.py "How are you my friend?"
python translate_gui.py
```
`translate_client.py` is the command-line client (no library to install); `translate_gui.py` opens a `tkinter` window.

### PHP client (`client-php/`)
```
set "TRANSLATOR_USER=my_username"
set "TRANSLATOR_PASSWORD=my_password"
cd client-php
php translate_client.php "How are you my friend?"
php -S localhost:8000
```
`translate_client.php` is the command-line client; `index.php` is a **web page** (form) to open at `http://localhost:8000`.

### React Native mobile application (`mobile-react-native/`)
```
cd mobile-react-native
npm install
npx expo start
```
Open **Expo Go** on the phone and scan the QR code. In the application's "Service settings", enter the service address, the username and the password.

For the phone to reach the PC:
- **Wi-Fi**: start the service with `HOST=0.0.0.0`, allow ports 8080 and 8081 in the firewall, and use the PC's IP address: `http://PC_IP:8080/api/translate`.
- **USB (reliable method)**: enable USB debugging, plug in the phone, then run `adb reverse tcp:8081 tcp:8081` and `adb reverse tcp:8080 tcp:8080`. The service address becomes `http://localhost:8080/api/translate`.

### Screenshots

**Chrome extension** (side panel)

![Chrome extension](docs/screenshots/extension.png)

**PHP client** (web page)

![PHP client](docs/screenshots/php.png)

**Python client** (window)

![Python client](docs/screenshots/python.png)

**React Native mobile application**

![Mobile application](docs/screenshots/mobile.jpg)

**cURL test** (401 without credentials, 200 with credentials)

![cURL test](docs/screenshots/curl.png)

## 9. UML diagrams

**Class diagram**: structure of the Java service.

![Class diagram](docs/class-diagram.png)

**Deployment diagram**: the server, the clients and the LLM.

![Deployment diagram](docs/deployment-diagram.png)

**Sequence diagram**: one translation request, including the error cases.

![Sequence diagram](docs/sequence-diagram.png)

**Use case diagram**

![Use case diagram](docs/usecase-diagram.png)

## 10. Optional features implemented

| Option in the assignment | Implementation |
|---|---|
| Speech translation (voice-to-voice) | Microphone button of the Chrome extension: speech recognition, translation, playback |
| Read aloud | Listen button and automatic playback (browser speech synthesis) |
| Embedded container | Built-in Grizzly server: the service is standalone, with no application server |
| Optional diagrams | Use case and sequence |
| Local LLM | Not implemented |

## 11. Difficulties encountered

- **Darija quality**: a first prompt produced Modern Standard Arabic and altered first names. The prompt sent to Gemini now requires spoken Darija, Moroccan vocabulary, examples, and proper names written in Arabic letters.
- **Free AI quota**: an overrun (HTTP 429) is converted by an `ExceptionMapper` into a clear `503` response for the clients.
- **Authentication in Chrome**: without precautions, a 401 response opens the browser's own login window. The extension therefore sends its own Basic header with `credentials: "omit"`.
- **Phone access to the service**: Wi-Fi and the firewall blocked the connection; the reliable solution was USB port forwarding (`adb reverse`).
- **Environment variables**: they are specific to each command window, which caused 401 errors whenever the client did not have the same credentials as the service.

## 12. Limitations and possible improvements

- Basic authentication sends the credentials unencrypted over HTTP: in production, use **HTTPS**.
- A JAX-RS filter was chosen for Basic authentication; the full Jakarta Authentication specification is mostly intended for application servers.
- No automated tests (JUnit): testing was done with cURL and with each client.
- No rate limiting and no translation cache.
- Idea: deployment with a local LLM (for example Ollama) to work without Internet.

## 13. Progress

| Item | Status |
|---|---|
| Java REST service (`TranslatorResource`) | ✅ |
| Gemini (LLM) call | ✅ |
| Basic authentication | ✅ |
| cURL tests | ✅ |
| Chrome extension (Manifest V3, side panel, right-click) | ✅ |
| PHP and Python clients | ✅ |
| React Native application | ✅ |
| Speech translation and read aloud | ✅ |
| UML (class, deployment, sequence, use case) | ✅ |
| Demo video | ✅ |

## 14. Author

**Oumoukelthoum**, M1 Web Intelligence & Data Science, Faculty of Sciences Dhar El Mehraz, Sidi Mohamed Ben Abdellah University (Fez).
Module: Data Exchange and Interoperability. Supervisor: Pr. El Habib Nfaoui.

Demo video: https://drive.google.com/file/d/1T94kJFES9_fFZJob0yvlGDjsMJFknPdj/view
