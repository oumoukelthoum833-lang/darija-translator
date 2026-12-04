package ma.tp.translator;

import jakarta.annotation.Priority;
import jakarta.ws.rs.Priorities;
import jakarta.ws.rs.container.ContainerRequestContext;
import jakarta.ws.rs.container.ContainerRequestFilter;
import jakarta.ws.rs.core.HttpHeaders;
import jakarta.ws.rs.core.MediaType;
import jakarta.ws.rs.core.Response;
import jakarta.ws.rs.core.SecurityContext;
import jakarta.ws.rs.ext.Provider;

import java.security.Principal;

/**
 * Authentification Basic : chaque requête doit contenir
 * "Authorization: Basic base64(identifiant:motdepasse)".
 * Sans identifiants valides, la réponse est 401 Unauthorized (voir le cours, annexe HTTP).
 */
@Provider
@Priority(Priorities.AUTHENTICATION)
public class BasicAuthFilter implements ContainerRequestFilter {

    private final String expectedUser = Config.require("TRANSLATOR_USER");
    private final String expectedPassword = Config.require("TRANSLATOR_PASSWORD");

    @Override
    public void filter(ContainerRequestContext context) {
        BasicCredentials credentials = BasicCredentials.parse(context.getHeaderString(HttpHeaders.AUTHORIZATION));

        if (credentials == null || !credentials.matches(expectedUser, expectedPassword)) {
            context.abortWith(Response.status(Response.Status.UNAUTHORIZED)
                    .header(HttpHeaders.WWW_AUTHENTICATE, "Basic realm=\"Darija Translator\", charset=\"UTF-8\"")
                    .type(MediaType.APPLICATION_JSON)
                    .entity(new ErrorMessage("Authentification requise"))
                    .build());
            return;
        }

        // On renseigne le SecurityContext (voir le cours : @Context SecurityContext)
        final SecurityContext previous = context.getSecurityContext();
        final String userName = credentials.user();
        context.setSecurityContext(new SecurityContext() {
            @Override
            public Principal getUserPrincipal() {
                return () -> userName;
            }

            @Override
            public boolean isUserInRole(String role) {
                return "user".equals(role);
            }

            @Override
            public boolean isSecure() {
                return previous != null && previous.isSecure();
            }

            @Override
            public String getAuthenticationScheme() {
                return SecurityContext.BASIC_AUTH;
            }
        });
    }
}
