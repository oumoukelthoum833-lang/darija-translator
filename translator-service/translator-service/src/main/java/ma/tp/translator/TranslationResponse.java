package ma.tp.translator;

/** Corps JSON de la réponse : { "translation": "...", "model": "..." } */
public class TranslationResponse {

    private String translation;
    private String model;

    public TranslationResponse() {
    }

    public TranslationResponse(String translation, String model) {
        this.translation = translation;
        this.model = model;
    }

    public String getTranslation() {
        return translation;
    }

    public void setTranslation(String translation) {
        this.translation = translation;
    }

    public String getModel() {
        return model;
    }

    public void setModel(String model) {
        this.model = model;
    }
}
