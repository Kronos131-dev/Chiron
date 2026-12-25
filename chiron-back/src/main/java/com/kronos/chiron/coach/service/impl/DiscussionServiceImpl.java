package com.kronos.chiron.coach.service.impl;

import com.kronos.chiron.coach.agent.AiUnavailableException;
import com.kronos.chiron.coach.agent.DemandeCoach;
import com.kronos.chiron.coach.agent.Ecoute;
import com.kronos.chiron.coach.agent.MoteurCoach;
import com.kronos.chiron.coach.dto.ActionDto;
import com.kronos.chiron.coach.dto.ChatRequest;
import com.kronos.chiron.coach.dto.ChatResponse;
import com.kronos.chiron.coach.model.AgentType;
import com.kronos.chiron.coach.model.Conversation;
import com.kronos.chiron.coach.service.ActionCoachService;
import com.kronos.chiron.coach.service.ConversationService;
import com.kronos.chiron.coach.service.DiscussionService;
import com.kronos.chiron.coach.service.PreparationDuTour;
import com.kronos.chiron.coach.service.ResumeConversationService;
import com.kronos.chiron.coach.tools.Tour;
import com.kronos.chiron.core.ia.model.UsageIa;
import com.kronos.chiron.core.ia.service.MesureIa;
import com.kronos.chiron.utilisateur.model.Utilisateur;
import com.kronos.chiron.utilisateur.persistence.UtilisateurRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;

import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.UUID;
import java.util.concurrent.CompletableFuture;
import java.util.concurrent.CompletionException;
import java.util.concurrent.ConcurrentHashMap;

import static com.kronos.chiron.core.exceptions.ErrorFactory.badRequest;
import static com.kronos.chiron.core.exceptions.ErrorFactory.notFound;

@Service
@RequiredArgsConstructor
@Slf4j
public class DiscussionServiceImpl implements DiscussionService {

    private static final String FIN_DE_SEANCE = "Ma séance est finie : termine-la et fais-m'en un bilan très court.";

    private final MoteurCoach moteur;
    private final UtilisateurRepository utilisateurs;
    private final ConversationService conversations;
    private final PreparationDuTour preparation;
    private final ActionCoachService actions;
    private final ResumeConversationService resumes;
    private final MesureIa mesure;

    private final Map<String, EchangeEnCours> enCours = new ConcurrentHashMap<>();

    @Override
    public ChatResponse repondre(String username, ChatRequest recue, Ecoute ecoute) {
        if (recue.message() == null || recue.message().isBlank()) throw badRequest("Le message est vide");
        ChatRequest demande = recue.cle() == null || recue.cle().isBlank() ? avecCle(recue) : recue;
        return uneSeuleFois(utilisateur(username), demande, ecoute);
    }

    @Override
    public ChatResponse terminerLaSeance(String username, ChatRequest demande) {
        return repondre(username, new ChatRequest(FIN_DE_SEANCE, demande.conversationId(), demande.language(), null,
                demande.cle()), Ecoute.MUETTE);
    }

    @Override
    public void arreter(String username, String cle) {
        EchangeEnCours echange = enCours.get(reperer(utilisateur(username), cle));
        if (echange != null) echange.arreter();
    }

    // WHY: un téléphone qui perd le réseau renvoie sa demande pendant que la première tourne encore ici.
    // Les laisser courir ensemble enregistrerait deux fois la même série : la seconde attend la première
    // et rend sa réponse.
    private ChatResponse uneSeuleFois(Utilisateur utilisateur, ChatRequest demande, Ecoute ecoute) {
        String repere = reperer(utilisateur, demande.cle());
        EchangeEnCours nouveau = new EchangeEnCours();
        EchangeEnCours premier = enCours.putIfAbsent(repere, nouveau);
        if (premier != null) return redire(premier.attendre(), ecoute);
        try {
            Optional<ChatResponse> dejaDonnee = conversations.reponseDejaDonnee(utilisateur, demande.cle());
            ChatResponse reponse = dejaDonnee.isPresent()
                    ? redire(dejaDonnee.get(), ecoute)
                    : echanger(utilisateur, demande, ecoute, nouveau);
            nouveau.issue.complete(reponse);
            return reponse;
        } catch (RuntimeException e) {
            nouveau.issue.completeExceptionally(e);
            throw e;
        } finally {
            // WHY: sans effet si l'issue est déjà connue. Une erreur de la JVM échappe au catch, et
            // l'envoi en double resterait à attendre une réponse qui ne viendra jamais.
            nouveau.issue.completeExceptionally(
                    new AiUnavailableException("Le coach IA est temporairement indisponible.", null));
            enCours.remove(repere);
        }
    }

    private ChatResponse echanger(Utilisateur utilisateur, ChatRequest demande, Ecoute ecoute,
            EchangeEnCours echange) {
        mesure.verifierQuota(utilisateur.getId());
        Conversation conversation = conversations.getOrCreate(utilisateur, demande.conversationId(), AgentType.CHIRON);
        ecoute.conversation(conversation.getId());
        Tour tour = Tour.duCoach(utilisateur.getId(), conversation.getId(), demande.cle(), demande.seance() != null);
        String reponse;
        try {
            reponse = moteur.repondre(new DemandeCoach(
                    preparation.messages(conversation, utilisateur.getId(), demande), tour,
                    demande.seance() == null ? UsageIa.CHAT : UsageIa.SEANCE, ecoute, echange::arrete));
        } catch (RuntimeException e) {
            if (!aEcrit(tour)) {
                if (demande.conversationId() == null) {
                    conversations.delete(utilisateur, conversation.getId(), AgentType.CHIRON);
                }
                throw e;
            }
            log.error("COACH_REPONSE_PERDUE le coach a écrit, puis sa réponse s'est perdue", e);
            reponse = reponsePerdue(demande.language());
        }
        if (reponse.isEmpty()) reponse = arretee(demande.language());
        conversations.recordExchange(conversation.getId(), demande.message(), reponse, demande.cle());
        Thread.startVirtualThread(() -> resumes.resumerSiLongue(conversation.getId(), utilisateur.getId()));
        return new ChatResponse(conversation.getId(), reponse, faites(tour));
    }

    private boolean aEcrit(Tour tour) {
        return !faites(tour).isEmpty();
    }

    private List<ActionDto> faites(Tour tour) {
        return actions.parTour(tour.utilisateurId(), List.of(tour.cle())).getOrDefault(tour.cle(), List.of());
    }

    private static ChatResponse redire(ChatResponse reponse, Ecoute ecoute) {
        ecoute.conversation(reponse.conversationId());
        reponse.actions().forEach(ecoute::action);
        ecoute.texte(reponse.reply());
        return reponse;
    }

    private static ChatRequest avecCle(ChatRequest demande) {
        return new ChatRequest(demande.message(), demande.conversationId(), demande.language(), demande.seance(),
                UUID.randomUUID().toString());
    }

    private static String reperer(Utilisateur utilisateur, String cle) {
        return utilisateur.getId() + ":" + cle;
    }

    private static String reponsePerdue(String langue) {
        return enAnglais(langue)
                ? "I wrote to your log, but my answer got lost on the way. Check the entry before asking me again."
                : "J'ai écrit dans ton carnet, mais ma réponse s'est perdue en route. Vérifie ce qui est noté avant de "
                        + "me le redemander.";
    }

    private static String arretee(String langue) {
        return enAnglais(langue) ? "Stopped." : "Arrêté.";
    }

    private static boolean enAnglais(String langue) {
        return "en".equalsIgnoreCase(langue);
    }

    private Utilisateur utilisateur(String username) {
        return utilisateurs.findByUsername(username)
                .orElseThrow(() -> notFound("Utilisateur introuvable : " + username));
    }

    private static final class EchangeEnCours {

        private final CompletableFuture<ChatResponse> issue = new CompletableFuture<>();
        private volatile boolean arrete;

        boolean arrete() {
            return arrete;
        }

        void arreter() {
            arrete = true;
        }

        ChatResponse attendre() {
            try {
                return issue.join();
            } catch (CompletionException e) {
                throw e.getCause() instanceof RuntimeException cause
                        ? cause
                        : new AiUnavailableException("Le coach IA est temporairement indisponible.", e);
            }
        }
    }
}
