package ma.tp.translator;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.fasterxml.jackson.databind.node.ObjectNode;

import java.io.IOException;
import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.nio.charset.StandardCharsets;
import java.time.Duration;

/**
 * Appelle l'API Gemini pour traduire un texte vers la darija.
 * Le nom du modèle et l'adresse de l'API sont configurables par variables d'environnement.
 */
public class GeminiService {

    private static final ObjectMapper MAPPER = new ObjectMapper();

    private final HttpClient http = HttpClient.newBuilder()
            .connectTimeout(Duration.ofSeconds(10))
            .build();

    public String getModel() {
        return Config.isMock() ? "mock" : Config.get("GEMINI_MODEL", "gemini-flash-lite-latest");
    }

    public String translate(String text, String sourceLanguage) {
        if (Config.isMock()) {
            return "[MOCK] " + text;
        }

        String apiKey = Config.require("GEMINI_API_KEY");
        String baseUrl = Config.get("GEMINI_BASE_URL", "https://generativelanguage.googleapis.com");
        String url = baseUrl + "/v1beta/models/" + getModel() + ":generateContent";

        String from = (sourceLanguage == null || sourceLanguage.isBlank())
                ? "the language of the text (detect it automatically)"
                : sourceLanguage.trim();
        String instruction = "You are a professional translator specialized in Moroccan Arabic (Darija). "
                + "Translate the user's text from " + from + " into authentic spoken Moroccan Darija, "
                + "written in Arabic script.\n"
                + "Rules:\n"
                + "- Write the way people really speak in Morocco (Casablanca, Rabat, Marrakech). "
                + "Do NOT use Modern Standard Arabic (Fusha), and do not use Egyptian, Levantine or Gulf dialects.\n"
                + "- Use typical Darija words and grammar, for example: بغيت (I want), دابا (now), بزاف (a lot), "
                + "مزيان (good), كاين (there is), شنو (what), فين (where), شحال (how much / how many), "
                + "علاش (why), واش (question particle), ديال (of), and the negation ما ... ش.\n"
                + "- Proper names (people, places, universities, brands) keep their own identity but MUST be written "
                + "phonetically in ARABIC LETTERS, never in Latin letters "
                + "(for example: Emma -> إيما, Youssef -> يوسف, John -> جون). "
                + "Never replace a name with a different, more famous name.\n"
                + "- The whole answer must be in Arabic script: no Latin letters at all, except for things that "
                + "cannot be transliterated (URLs, e-mail addresses, code, acronyms such as AI or USB).\n"
                + "- Keep numbers, emojis and punctuation. Keep the tone and the level of formality of the original.\n"
                + "- Return only the translation, with no explanations, notes, transliteration or quotation marks.\n"
                + "Examples:\n"
                + "English: How are you?  ->  لاباس عليك؟\n"
                + "English: I want to eat now.  ->  بغيت ناكل دابا.\n"
                + "English: My name is Sara and I live in Rabat.  ->  سميتي سارة وساكنة فالرباط.\n"
                + "English: I study at Cadi Ayyad University with my friend John.  ->  كنقرا فجامعة القاضي عياض مع صاحبي جون.";

        // Corps de la requête : { systemInstruction: {...}, contents: [ {parts: [ {text} ]} ] }
        ObjectNode body = MAPPER.createObjectNode();
        body.putObject("systemInstruction").putArray("parts").addObject().put("text", instruction);
        // Température basse : traductions plus stables et fidèles
        body.putObject("generationConfig").put("temperature", 0.3);
        body.putArray("contents").addObject().putArray("parts").addObject().put("text", text);

        try {
            HttpRequest request = HttpRequest.newBuilder(URI.create(url))
                    .timeout(Duration.ofSeconds(30))
                    .header("Content-Type", "application/json")
                    .header("x-goog-api-key", apiKey)
                    .POST(HttpRequest.BodyPublishers.ofString(MAPPER.writeValueAsString(body), StandardCharsets.UTF_8))
                    .build();

            HttpResponse<String> response = http.send(request,
                    HttpResponse.BodyHandlers.ofString(StandardCharsets.UTF_8));

            if (response.statusCode() != 200) {
                String details = response.body();
                if (details.length() > 300) {
                    details = details.substring(0, 300);
                }
                System.err.println("Gemini a répondu HTTP " + response.statusCode() + " : " + details);
                throw new LlmException(response.statusCode(), "Erreur du fournisseur d'IA");
            }
            return extractText(response.body());

        } catch (IOException e) {
            System.err.println("Appel à Gemini impossible : " + e.getMessage());
            throw new LlmException(0, "Fournisseur d'IA injoignable");
        } catch (InterruptedException e) {
            Thread.currentThread().interrupt();
            throw new LlmException(0, "Appel interrompu");
        }
    }

    /** Réponse : { candidates: [ { content: { parts: [ {text}, ... ] } } ] } */
    static String extractText(String json) throws IOException {
        JsonNode parts = MAPPER.readTree(json).at("/candidates/0/content/parts");
        StringBuilder result = new StringBuilder();
        if (parts.isArray()) {
            for (JsonNode part : parts) {
                // On ignore les éventuelles "pensées" du modèle
                if (part.path("thought").asBoolean(false)) {
                    continue;
                }
                result.append(part.path("text").asText(""));
            }
        }
        String text = result.toString().trim();
        if (text.isEmpty()) {
            throw new LlmException(200, "Réponse vide de l'IA");
        }
        return text;
    }
}
