package ma.tp.translator;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;

/** Corps JSON de la requête : { "text": "Hello", "sourceLanguage": "English" } */
@JsonIgnoreProperties(ignoreUnknown = true)
public class TranslationRequest {

    private String text;
    private String sourceLanguage; // facultatif : détection automatique si absent

    public TranslationRequest() {
    }

    public String getText() {
        return text;
    }

    public void setText(String text) {
        this.text = text;
    }

    public String getSourceLanguage() {
        return sourceLanguage;
    }

    public void setSourceLanguage(String sourceLanguage) {
        this.sourceLanguage = sourceLanguage;
    }
}
