package com.kronos.chiron.coach.agent;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;

import java.util.Locale;

public abstract class AgentRouter<A> {

    private static final Logger log = LoggerFactory.getLogger(AgentRouter.class);

    private static final int MAX_ATTEMPTS = 2;
    private static final long BASE_BACKOFF_MS = 400L;

    private final A agent;
    private final ConversationMemoryManager memoryManager;

    protected AgentRouter(A agent, ConversationMemoryManager memoryManager) {
        this.agent = agent;
        this.memoryManager = memoryManager;
    }

    protected abstract String call(A agent, String memoryId, String userMessage);

    // WHY: une panne passagère se relance une fois, jamais après une écriture : le modèle rejouerait
    // tout le tour, et la série déjà enregistrée le serait une seconde fois. La mémoire repart de la
    // base après chaque échec, parce qu'un appel d'outil interrompu y laisse un tour à moitié écrit
    // que le modèle refuse ensuite.
    public String chat(String memoryId, String message) {
        for (int tentative = 1;; tentative++) {
            try {
                return call(agent, memoryId, message);
            } catch (RuntimeException e) {
                boolean aEcrit = memoryManager.aEcritDepuisLaQuestion(memoryId);
                memoryManager.reset(memoryId);
                if (aEcrit) {
                    log.error("Le coach IA a écrit puis perdu sa réponse", e);
                    throw new EcritureSansReponseException(e);
                }
                if (tentative == MAX_ATTEMPTS || !isTransient(e)) {
                    log.error("Le coach IA n'a pas répondu après {} tentative(s)", tentative, e);
                    throw new AiUnavailableException("Le coach IA est temporairement indisponible.", e);
                }
                log.warn("Coach IA : erreur transitoire (tentative {}/{}), réessai", tentative, MAX_ATTEMPTS, e);
                sleep(BASE_BACKOFF_MS * tentative);
            }
        }
    }

    private boolean isTransient(Throwable e) {
        for (Throwable t = e; t != null; t = t.getCause()) {
            String msg = t.getMessage();
            if (msg != null) {
                String m = msg.toLowerCase(Locale.ROOT);
                if (m.contains("503") || m.contains("unavailable") || m.contains("overloaded")
                        || m.contains("timeout") || m.contains("timed out") || m.contains("deadline")
                        || m.contains("429") || m.contains("rate limit")) {
                    return true;
                }
            }
        }
        return false;
    }

    private void sleep(long millis) {
        try {
            Thread.sleep(millis);
        } catch (InterruptedException ie) {
            Thread.currentThread().interrupt();
        }
    }
}
