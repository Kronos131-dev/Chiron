package com.kronos.chiron.coach.agent;

import com.kronos.chiron.coach.configuration.ModeleIaConfig;
import com.kronos.chiron.coach.model.Origine;
import com.kronos.chiron.coach.tools.CatalogueOutils;
import com.kronos.chiron.core.ia.UsageRendu;
import com.kronos.chiron.core.ia.model.AppelIa;
import com.kronos.chiron.core.ia.model.IssueIa;
import com.kronos.chiron.core.ia.service.MesureIa;
import dev.langchain4j.agent.tool.ToolExecutionRequest;
import dev.langchain4j.agent.tool.ToolSpecification;
import dev.langchain4j.data.message.AiMessage;
import dev.langchain4j.data.message.ChatMessage;
import dev.langchain4j.data.message.ToolExecutionResultMessage;
import dev.langchain4j.exception.NonRetriableException;
import dev.langchain4j.model.chat.StreamingChatModel;
import dev.langchain4j.model.chat.request.ChatRequest;
import dev.langchain4j.model.chat.request.ToolChoice;
import dev.langchain4j.model.chat.response.ChatResponse;
import dev.langchain4j.model.openai.OpenAiChatResponseMetadata;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Component;
import tools.jackson.core.JacksonException;
import tools.jackson.databind.json.JsonMapper;

import java.time.Duration;
import java.util.ArrayList;
import java.util.List;
import java.util.concurrent.CompletableFuture;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;

@Component
@Slf4j
public class MoteurCoach {

    private static final int ETAPES_MAX = 12;
    private static final int ESSAIS = 2;
    private static final Duration PAUSE_AVANT_REPRISE = Duration.ofMillis(400);
    private static final String ARRET = "Arrêté par l'athlète, rien n'a été fait.";

    private final StreamingChatModel modele;
    private final ModeleIaConfig reglages;
    private final CatalogueOutils catalogue;
    private final MesureIa mesure;
    private final JsonMapper json;
    private final List<ToolSpecification> outils;

    public MoteurCoach(StreamingChatModel modele, ModeleIaConfig reglages, CatalogueOutils catalogue, MesureIa mesure,
            JsonMapper json) {
        this.modele = modele;
        this.reglages = reglages;
        this.catalogue = catalogue;
        this.mesure = mesure;
        this.json = json;
        this.outils = catalogue.pour(Origine.COACH).stream().map(CatalogueOutils.Outil::specification).toList();
    }

    public String repondre(DemandeCoach demande) {
        AppelIa appel = AppelIa.builder().usage(demande.usage()).utilisateurId(demande.tour().utilisateurId())
                .modele(reglages.nomDuModele()).issue(IssueIa.ECHEC).build();
        long debut = System.nanoTime();
        try {
            String texte = derouler(demande, appel, debut);
            appel.setIssue(demande.arretee().getAsBoolean() ? IssueIa.ARRETE : IssueIa.REUSSITE);
            return texte;
        } finally {
            appel.setDureeMs(LectureDuFlux.ecoulees(debut));
            mesure.noter(appel);
        }
    }

    private String derouler(DemandeCoach demande, AppelIa appel, long debut) {
        List<ChatMessage> messages = new ArrayList<>(demande.messages());
        StringBuilder dit = new StringBuilder();
        for (int etape = 1;; etape++) {
            AiMessage message = demander(messages, etape == ETAPES_MAX, demande, dit, appel, debut);
            if (demande.arretee().getAsBoolean() || !message.hasToolExecutionRequests()) return dit.toString().strip();
            messages.add(message);
            messages.addAll(agir(message.toolExecutionRequests(), demande));
            appel.setOutils(appel.getOutils() + message.toolExecutionRequests().size());
            if (demande.arretee().getAsBoolean()) return dit.toString().strip();
        }
    }

    // WHY: on reprend l'étape, jamais le tour. Les outils déjà exécutés restent dans les messages, une
    // série notée ne l'est donc pas deux fois. Dès qu'un mot est affiché, on ne recommence plus : la
    // réponse changerait sous les yeux de l'athlète.
    private AiMessage demander(List<ChatMessage> messages, boolean derniereEtape, DemandeCoach demande,
            StringBuilder dit, AppelIa appel, long debut) {
        for (int essai = 1;; essai++) {
            LectureDuFlux flux = new LectureDuFlux(demande, dit, appel, debut);
            try {
                modele.chat(requete(messages, derniereEtape, demande), flux);
                ChatResponse reponse = flux.attendre(ModeleIaConfig.DELAI_CONVERSATION);
                compter(reponse, appel);
                return reponse.aiMessage();
            } catch (RuntimeException e) {
                if (essai == ESSAIS || flux.aParle() || e instanceof NonRetriableException) {
                    throw new AiUnavailableException("Le coach IA est temporairement indisponible.", e);
                }
                log.warn("COACH_REPRISE etape ratée : {}", e.toString());
                patienter();
            }
        }
    }

    private ChatRequest requete(List<ChatMessage> messages, boolean derniereEtape, DemandeCoach demande) {
        return ChatRequest.builder().messages(messages)
                .parameters(reglages.parametres(demande.tour().conversationId())
                        .toolSpecifications(outils)
                        .toolChoice(derniereEtape ? ToolChoice.NONE : ToolChoice.AUTO)
                        .build())
                .build();
    }

    private List<ChatMessage> agir(List<ToolExecutionRequest> appels, DemandeCoach demande) {
        if (appels.size() == 1 || appels.stream().anyMatch(appel -> catalogue.ecrit(appel.name()))) {
            return appels.stream().map(appel -> agir(appel, demande)).toList();
        }
        try (ExecutorService fils = Executors.newVirtualThreadPerTaskExecutor()) {
            return appels.stream().map(appel -> CompletableFuture.supplyAsync(() -> agir(appel, demande), fils))
                    .toList().stream().map(CompletableFuture::join).toList();
        }
    }

    private ChatMessage agir(ToolExecutionRequest appel, DemandeCoach demande) {
        if (demande.arretee().getAsBoolean()) return ToolExecutionResultMessage.from(appel, ARRET);
        demande.ecoute().outil(appel.name());
        CatalogueOutils.Issue issue = catalogue.executer(appel.name(), appel.arguments(), demande.tour());
        if (issue.action() != null) demande.ecoute().action(issue.action());
        return ToolExecutionResultMessage.from(appel, issue.erreur() ? "ÉCHEC : " + issue.texte() : issue.texte());
    }

    // WHY: le prix facturé n'est que dans le dernier événement du flux, sous un champ propre à OpenRouter
    // que LangChain4j ne relit pas.
    private void compter(ChatResponse reponse, AppelIa appel) {
        if (!(reponse.metadata() instanceof OpenAiChatResponseMetadata recu) || recu.rawServerSentEvents() == null) {
            return;
        }
        recu.rawServerSentEvents().reversed().stream().map(evenement -> evenement.data())
                .filter(donnees -> donnees != null && donnees.contains("\"usage\"")).findFirst()
                .ifPresent(donnees -> {
                    try {
                        UsageRendu.lire(json.readTree(donnees).path("usage")).reporterSur(appel);
                    } catch (JacksonException e) {
                        log.debug("IA_USAGE_ILLISIBLE");
                    }
                });
    }

    private static void patienter() {
        try {
            Thread.sleep(PAUSE_AVANT_REPRISE);
        } catch (InterruptedException e) {
            Thread.currentThread().interrupt();
        }
    }
}
