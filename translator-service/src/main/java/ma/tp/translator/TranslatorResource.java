package ma.tp.translator;

import jakarta.ws.rs.Consumes;
import jakarta.ws.rs.GET;
import jakarta.ws.rs.POST;
import jakarta.ws.rs.Path;
import jakarta.ws.rs.Produces;
import jakarta.ws.rs.QueryParam;
import jakarta.ws.rs.WebApplicationException;
import jakarta.ws.rs.core.MediaType;
import jakarta.ws.rs.core.Response;

/**
 * Ressource REST de traduction vers la darija.
 *
 * - POST /api/translate  corps JSON {"text": "...", "sourceLanguage": "..."}
 * - GET  /api/translate?text=...&source=...  (pratique pour tester dans un navigateur)
 *
 * Rappel du cours : une nouvelle instance de cette classe est créée à chaque requête,
 * c'est pourquoi le service d'IA est partagé (static).
 */
@Path("translate")
@Produces(MediaType.APPLICATION_JSON)
public class TranslatorResource {

    private static final int MAX_LENGTH = 2000;
    private static final GeminiService SERVICE = new GeminiService();

    @POST
    @Consumes(MediaType.APPLICATION_JSON)
    public TranslationResponse translate(TranslationRequest request) {
        if (request == null) {
            throw badRequest("Corps de requête manquant");
        }
        return doTranslate(request.getText(), request.getSourceLanguage());
    }

    @GET
    public TranslationResponse translateFromQuery(@QueryParam("text") String text,
                                                  @QueryParam("source") String source) {
        return doTranslate(text, source);
    }

    private TranslationResponse doTranslate(String text, String source) {
        if (text == null || text.isBlank()) {
            throw badRequest("Le paramètre 'text' est obligatoire");
        }
        if (text.length() > MAX_LENGTH) {
            throw badRequest("Texte trop long (maximum " + MAX_LENGTH + " caractères)");
        }
        String translation = SERVICE.translate(text.trim(), source);
        return new TranslationResponse(translation, SERVICE.getModel());
    }

    private WebApplicationException badRequest(String message) {
        Response response = Response.status(Response.Status.BAD_REQUEST)
                .entity(new ErrorMessage(message))
                .type(MediaType.APPLICATION_JSON)
                .build();
        return new WebApplicationException(response);
    }
}
