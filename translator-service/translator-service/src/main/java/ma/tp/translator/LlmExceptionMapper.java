package ma.tp.translator;

import jakarta.ws.rs.core.MediaType;
import jakarta.ws.rs.core.Response;
import jakarta.ws.rs.ext.ExceptionMapper;
import jakarta.ws.rs.ext.Provider;

/**
 * Transforme une erreur du LLM en réponse HTTP claire (voir le cours : ExceptionMapper) :
 * - quota dépassé chez le fournisseur (429) : 503 Service Unavailable
 * - toute autre erreur du fournisseur       : 502 Bad Gateway
 */
@Provider
public class LlmExceptionMapper implements ExceptionMapper<LlmException> {

    @Override
    public Response toResponse(LlmException exception) {
        boolean quota = exception.getUpstreamStatus() == 429;
        int status = quota ? 503 : 502;
        String message = quota
                ? "Quota de l'IA dépassé, réessaie dans un instant"
                : "Le service de traduction (IA) est indisponible";
        return Response.status(status)
                .entity(new ErrorMessage(message))
                .type(MediaType.APPLICATION_JSON)
                .build();
    }
}
