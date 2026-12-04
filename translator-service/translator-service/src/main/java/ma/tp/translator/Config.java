package ma.tp.translator;

/**
 * Lecture de la configuration dans les variables d'environnement.
 * Les secrets (clé Gemini, mot de passe) ne sont jamais écrits dans le code.
 */
public final class Config {

    private Config() {
    }

    public static String get(String name, String defaultValue) {
        String value = System.getenv(name);
        return (value == null || value.isBlank()) ? defaultValue : value.trim();
    }

    public static String require(String name) {
        String value = get(name, null);
        if (value == null) {
            throw new IllegalStateException("Variable d'environnement manquante : " + name);
        }
        return value;
    }

    /** Mode simulation : renvoie une fausse traduction, sans appeler l'IA. */
    public static boolean isMock() {
        return Boolean.parseBoolean(get("TRANSLATOR_MOCK", "false"));
    }
}
