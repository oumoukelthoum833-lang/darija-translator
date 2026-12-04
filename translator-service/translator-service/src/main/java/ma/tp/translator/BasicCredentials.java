package ma.tp.translator;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.util.Base64;

/**
 * Lecture d'un en-tête "Authorization: Basic ..." :
 * la valeur est "identifiant:mot de passe" encodée en Base64.
 */
public record BasicCredentials(String user, String password) {

    /** Renvoie les identifiants, ou null si l'en-tête est absent ou mal formé. */
    public static BasicCredentials parse(String authorizationHeader) {
        if (authorizationHeader == null || !authorizationHeader.regionMatches(true, 0, "Basic ", 0, 6)) {
            return null;
        }
        try {
            byte[] raw = Base64.getDecoder().decode(authorizationHeader.substring(6).trim());
            String decoded = new String(raw, StandardCharsets.UTF_8);
            int colon = decoded.indexOf(':');
            if (colon < 0) {
                return null;
            }
            return new BasicCredentials(decoded.substring(0, colon), decoded.substring(colon + 1));
        } catch (IllegalArgumentException e) {
            return null; // Base64 invalide
        }
    }

    /** Comparaison en temps constant (évite de révéler le mot de passe par le temps de réponse). */
    public boolean matches(String expectedUser, String expectedPassword) {
        boolean sameUser = MessageDigest.isEqual(
                user.getBytes(StandardCharsets.UTF_8), expectedUser.getBytes(StandardCharsets.UTF_8));
        boolean samePassword = MessageDigest.isEqual(
                password.getBytes(StandardCharsets.UTF_8), expectedPassword.getBytes(StandardCharsets.UTF_8));
        return sameUser && samePassword;
    }
}
