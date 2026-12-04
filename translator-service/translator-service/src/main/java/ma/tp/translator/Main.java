package ma.tp.translator;

import org.glassfish.grizzly.http.server.HttpServer;
import org.glassfish.jersey.grizzly2.httpserver.GrizzlyHttpServerFactory;
import org.glassfish.jersey.server.ResourceConfig;

import java.net.URI;

/** Démarre le service REST avec le serveur embarqué Grizzly (mode autonome, Java SE). */
public class Main {

    public static void main(String[] args) throws Exception {
        // Le service refuse de démarrer sans identifiants : il ne doit jamais être ouvert à tous.
        try {
            Config.require("TRANSLATOR_USER");
            Config.require("TRANSLATOR_PASSWORD");
            if (!Config.isMock()) {
                Config.require("GEMINI_API_KEY");
            }
        } catch (IllegalStateException e) {
            System.err.println("ERREUR : " + e.getMessage());
            System.err.println("Définis les variables d'environnement avant de lancer (voir le README).");
            System.exit(1);
        }

        String host = Config.get("HOST", "localhost");
        String port = Config.get("PORT", "8080");
        URI baseUri = URI.create("http://" + host + ":" + port + "/api/");

        // Jersey cherche dans ce package les classes annotées (@Path, @Provider...)
        ResourceConfig config = new ResourceConfig().packages("ma.tp.translator");
        HttpServer server = GrizzlyHttpServerFactory.createHttpServer(baseUri, config);
        Runtime.getRuntime().addShutdownHook(new Thread(server::shutdownNow));

        System.out.println("Service démarré : " + baseUri + "translate");
        System.out.println(Config.isMock()
                ? "Mode SIMULATION : aucune IA n'est appelée."
                : "Modèle IA : " + new GeminiService().getModel());
        System.out.println("Ctrl+C pour arrêter.");
        Thread.currentThread().join();
    }
}
