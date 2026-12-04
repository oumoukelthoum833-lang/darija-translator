package ma.tp.translator;

/** Erreur survenue pendant l'appel au LLM (quota dépassé, service indisponible, réponse vide...). */
public class LlmException extends RuntimeException {

    private final int upstreamStatus;

    public LlmException(int upstreamStatus, String message) {
        super(message);
        this.upstreamStatus = upstreamStatus;
    }

    /** Code HTTP renvoyé par le fournisseur d'IA (0 si aucune réponse n'a été reçue). */
    public int getUpstreamStatus() {
        return upstreamStatus;
    }
}
