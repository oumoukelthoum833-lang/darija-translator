import React, { useState } from "react";
import {
  ActivityIndicator,
  Keyboard,
  Platform,
  SafeAreaView,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";

// Remplace l'adresse par l'IP de ton PC sur le Wi-Fi (voir le README), ex. http://192.168.1.20:8080/api/translate
const DEFAULT_URL = "http://192.168.1.20:8080/api/translate";

const ERREURS = {
  400: "Texte invalide ou vide.",
  401: "Identifiants refusés : vérifie les paramètres.",
  502: "Le service d'IA est indisponible.",
  503: "Quota de l'IA dépassé, réessaie dans un instant.",
};

// Encodage Base64 écrit à la main (fonctionne sur toutes les versions de React Native)
const B64 = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/";
function toBase64(text) {
  const bytes = unescape(encodeURIComponent(text)); // UTF-8
  let out = "";
  for (let i = 0; i < bytes.length; i += 3) {
    const a = bytes.charCodeAt(i);
    const b = i + 1 < bytes.length ? bytes.charCodeAt(i + 1) : NaN;
    const c = i + 2 < bytes.length ? bytes.charCodeAt(i + 2) : NaN;
    out += B64[a >> 2];
    out += B64[((a & 3) << 4) | (isNaN(b) ? 0 : b >> 4)];
    out += isNaN(b) ? "=" : B64[((b & 15) << 2) | (isNaN(c) ? 0 : c >> 6)];
    out += isNaN(c) ? "=" : B64[c & 63];
  }
  return out;
}

export default function App() {
  const [text, setText] = useState("");
  const [result, setResult] = useState("");
  const [status, setStatus] = useState("");
  const [isError, setIsError] = useState(false);
  const [loading, setLoading] = useState(false);

  const [showSettings, setShowSettings] = useState(false);
  const [url, setUrl] = useState(DEFAULT_URL);
  const [user, setUser] = useState("");
  const [password, setPassword] = useState("");

  const fail = (message) => {
    setIsError(true);
    setStatus(message);
  };

  const translate = async () => {
    Keyboard.dismiss();
    if (!text.trim()) return fail("Écris un texte d'abord.");
    if (!user || !password) {
      setShowSettings(true);
      return fail("Renseigne l'identifiant et le mot de passe dans les paramètres.");
    }

    setLoading(true);
    setIsError(false);
    setStatus("");
    try {
      const response = await fetch(url.trim(), {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          // trim() : le clavier du téléphone ajoute parfois un espace invisible
          Authorization: "Basic " + toBase64(`${user.trim()}:${password.trim()}`),
        },
        body: JSON.stringify({ text: text.trim() }),
      });
      if (!response.ok) {
        return fail(`Erreur ${response.status} : ${ERREURS[response.status] || "erreur du service."}`);
      }
      const data = await response.json();
      setResult(data.translation);
    } catch (e) {
      fail("Service injoignable. Vérifie l'adresse, le Wi-Fi et que le service est démarré.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="dark-content" />
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        <Text style={styles.title}>Traducteur Darija</Text>

        <Text style={styles.label}>Texte à traduire</Text>
        <TextInput
          style={[styles.input, styles.multiline]}
          multiline
          value={text}
          onChangeText={setText}
          placeholder="Écris un texte..."
        />

        <TouchableOpacity style={styles.button} onPress={translate} disabled={loading}>
          {loading ? <ActivityIndicator color="#fff" /> : <Text style={styles.buttonText}>Traduire</Text>}
        </TouchableOpacity>

        <Text style={styles.label}>Traduction (darija)</Text>
        <View style={styles.resultBox}>
          <Text style={styles.resultText} selectable>
            {result}
          </Text>
        </View>

        {status ? <Text style={[styles.status, isError && styles.error]}>{status}</Text> : null}

        <TouchableOpacity onPress={() => setShowSettings(!showSettings)}>
          <Text style={styles.settingsToggle}>{showSettings ? "▼" : "▶"} Paramètres du service</Text>
        </TouchableOpacity>
        {showSettings && (
          <View>
            <Text style={styles.label}>Adresse du service</Text>
            <TextInput style={styles.input} value={url} onChangeText={setUrl} autoCapitalize="none" autoCorrect={false} />
            <Text style={styles.label}>Identifiant</Text>
            <TextInput style={styles.input} value={user} onChangeText={setUser} autoCapitalize="none" autoCorrect={false} />
            <Text style={styles.label}>Mot de passe</Text>
            <TextInput style={styles.input} value={password} onChangeText={setPassword} secureTextEntry autoCapitalize="none" />
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#fff", paddingTop: Platform.OS === "android" ? StatusBar.currentHeight : 0 },
  content: { padding: 16 },
  title: { fontSize: 24, fontWeight: "700", marginBottom: 12 },
  label: { fontSize: 14, fontWeight: "600", marginTop: 12, marginBottom: 4 },
  input: { borderWidth: 1, borderColor: "#bbb", borderRadius: 8, padding: 10, fontSize: 16 },
  multiline: { minHeight: 110, textAlignVertical: "top" },
  button: { backgroundColor: "#1a73e8", borderRadius: 8, padding: 12, alignItems: "center", marginTop: 12 },
  buttonText: { color: "#fff", fontSize: 16, fontWeight: "600" },
  resultBox: { minHeight: 90, backgroundColor: "#f1f3f4", borderRadius: 8, padding: 12 },
  resultText: { fontSize: 22, textAlign: "right", writingDirection: "rtl" },
  status: { marginTop: 12, fontSize: 14 },
  error: { color: "#b00020" },
  settingsToggle: { marginTop: 24, fontSize: 15, fontWeight: "600" },
});
