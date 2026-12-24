package com.kronos.chiron.coach.agent;

import com.kronos.chiron.coach.configuration.ModeleIaConfig;
import com.kronos.chiron.coach.dto.ActionDto;
import com.kronos.chiron.coach.model.Origine;
import com.kronos.chiron.coach.tools.CatalogueOutils;
import com.kronos.chiron.coach.tools.CatalogueOutils.Issue;
import com.kronos.chiron.coach.tools.Tour;
import com.kronos.chiron.core.ia.model.AppelIa;
import com.kronos.chiron.core.ia.model.IssueIa;
import com.kronos.chiron.core.ia.model.UsageIa;
import com.kronos.chiron.core.ia.service.MesureIa;
import dev.langchain4j.agent.tool.ToolExecutionRequest;
import dev.langchain4j.data.message.AiMessage;
import dev.langchain4j.data.message.ChatMessage;
import dev.langchain4j.data.message.ToolExecutionResultMessage;
import dev.langchain4j.data.message.UserMessage;
import dev.langchain4j.exception.InvalidRequestException;
import dev.langchain4j.exception.RateLimitException;
import dev.langchain4j.http.client.sse.ServerSentEvent;
import dev.langchain4j.model.chat.StreamingChatModel;
import dev.langchain4j.model.chat.request.ChatRequest;
import dev.langchain4j.model.chat.request.ToolChoice;
import dev.langchain4j.model.chat.response.ChatResponse;
import dev.langchain4j.model.chat.response.PartialResponse;
import dev.langchain4j.model.chat.response.PartialResponseContext;
import dev.langchain4j.model.chat.response.StreamingChatResponseHandler;
import dev.langchain4j.model.chat.response.StreamingHandle;
import dev.langchain4j.model.openai.OpenAiChatRequestParameters;
import dev.langchain4j.model.openai.OpenAiChatResponseMetadata;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;
import tools.jackson.databind.json.JsonMapper;

import java.util.ArrayDeque;
import java.util.ArrayList;
import java.util.Deque;
import java.util.List;
import java.util.concurrent.atomic.AtomicBoolean;
import java.util.function.Consumer;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.times;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

class MoteurCoachTest {

    private static final Tour TOUR = Tour.duCoach(7L, 42L, "cle-1", false);

    private final CatalogueOutils catalogue = mock(CatalogueOutils.class);
    private final MesureIa mesure = mock(MesureIa.class);
    private final Deque<Consumer<StreamingChatResponseHandler>> scenario = new ArrayDeque<>();
    private final List<ChatRequest> demandes = new ArrayList<>();
    private final AtomicBoolean arret = new AtomicBoolean();
    private final Journal ecoute = new Journal();

    private MoteurCoach moteur;

    @BeforeEach
    void setUp() {
        ModeleIaConfig reglages = mock(ModeleIaConfig.class);
        when(reglages.nomDuModele()).thenReturn("modele-de-test");
        when(reglages.parametres(any())).thenAnswer(appel -> OpenAiChatRequestParameters.builder());
        when(catalogue.pour(Origine.COACH)).thenReturn(List.of());
        StreamingChatModel modele = new StreamingChatModel() {
            @Override
            public void doChat(ChatRequest demande, StreamingChatResponseHandler flux) {
                demandes.add(demande);
                scenario.remove().accept(flux);
            }
        };
        moteur = new MoteurCoach(modele, reglages, catalogue, mesure, JsonMapper.builder().build());
    }

    @Test
    void repondre_plainAnswer_isSaidPieceByPieceAndMeasured() {
        scenario.add(dire("Trois ", "séries."));

        assertThat(repondre()).isEqualTo("Trois séries.");

        assertThat(ecoute.evenements).containsExactly("texte:Trois ", "texte:séries.");
        AppelIa appel = mesuree();
        assertThat(appel.getIssue()).isEqualTo(IssueIa.REUSSITE);
        assertThat(appel.getPremierMotMs()).isNotNull();
        assertThat(appel.getJetonsEntree()).isEqualTo(1200);
        assertThat(appel.getJetonsCache()).isEqualTo(1000);
        assertThat(appel.getCoutUsd()).isEqualByComparingTo("0.00012");
    }

    @Test
    void repondre_toolThenAnswer_givesTheResultBackToTheModel() {
        ActionDto action = new ActionDto(5L, "enregistrerSeries", "Squat", List.of(), true, false);
        when(catalogue.executer("enregistrerSeries", "{}", TOUR)).thenReturn(new Issue("Fait", action, false));
        scenario.add(appeler("enregistrerSeries"));
        scenario.add(dire("Noté."));

        assertThat(repondre()).isEqualTo("Noté.");

        assertThat(ecoute.evenements).containsExactly("outil:enregistrerSeries", "action:5", "texte:Noté.");
        assertThat(demandes.getLast().messages().getLast())
                .isInstanceOfSatisfying(ToolExecutionResultMessage.class, m -> assertThat(m.text()).isEqualTo("Fait"));
        assertThat(mesuree().getOutils()).isEqualTo(1);
    }

    @Test
    void repondre_failedTool_isAnnouncedAsAFailureToTheModel() {
        when(catalogue.executer("corrigerSerie", "{}", TOUR)).thenReturn(new Issue("Aucune séance", null, true));
        scenario.add(appeler("corrigerSerie"));
        scenario.add(dire("Rien à corriger."));

        repondre();

        assertThat(((ToolExecutionResultMessage) demandes.getLast().messages().getLast()).text())
                .isEqualTo("ÉCHEC : Aucune séance");
    }

    @Test
    void repondre_severalReadings_keepTheOrderOfTheCalls() {
        when(catalogue.executer(anyString(), anyString(), any()))
                .thenAnswer(appel -> new Issue(appel.getArgument(0), null, false));
        scenario.add(appeler("lireSeances", "lireNutrition", "lireRecuperation"));
        scenario.add(dire("Voilà."));

        repondre();

        List<ChatMessage> recus = demandes.getLast().messages();
        assertThat(recus.subList(recus.size() - 3, recus.size()))
                .extracting(m -> ((ToolExecutionResultMessage) m).text())
                .containsExactly("lireSeances", "lireNutrition", "lireRecuperation");
    }

    // WHY: c'est la garantie contre les séries en double. Le fournisseur tombe après l'écriture ; seule
    // l'étape suivante repart, l'outil n'est pas rejoué.
    @Test
    void repondre_failureAfterAWrite_retriesTheStepWithoutReplayingTheTool() {
        when(catalogue.executer("enregistrerSeries", "{}", TOUR)).thenReturn(new Issue("Fait", null, false));
        scenario.add(appeler("enregistrerSeries"));
        scenario.add(flux -> flux.onError(new RateLimitException("429")));
        scenario.add(dire("Noté."));

        assertThat(repondre()).isEqualTo("Noté.");

        verify(catalogue, times(1)).executer(anyString(), anyString(), any());
    }

    @Test
    void repondre_emptyAnswer_isAskedAgain() {
        scenario.add(flux -> flux.onCompleteResponse(reponse(AiMessage.from(""))));
        scenario.add(dire("Me revoilà."));

        assertThat(repondre()).isEqualTo("Me revoilà.");
    }

    @Test
    void repondre_failureOnceWordsAreShown_isNotRestarted() {
        scenario.add(flux -> {
            morceau(flux, "Je pense que");
            flux.onError(new RateLimitException("429"));
        });

        assertThatThrownBy(this::repondre).isInstanceOf(AiUnavailableException.class);

        assertThat(demandes).hasSize(1);
        assertThat(mesuree().getIssue()).isEqualTo(IssueIa.ECHEC);
    }

    @Test
    void repondre_refusedRequest_isNotRetried() {
        scenario.add(flux -> flux.onError(new InvalidRequestException("400")));

        assertThatThrownBy(this::repondre).isInstanceOf(AiUnavailableException.class);

        assertThat(demandes).hasSize(1);
    }

    @Test
    void repondre_stoppedWhileSpeaking_keepsWhatWasSaid() {
        StreamingHandle robinet = mock(StreamingHandle.class);
        scenario.add(flux -> {
            morceau(flux, "Première phrase.");
            arret.set(true);
            flux.onPartialResponse(new PartialResponse(" Deuxième."), new PartialResponseContext(robinet));
        });

        assertThat(repondre()).isEqualTo("Première phrase.");

        verify(robinet).cancel();
        assertThat(mesuree().getIssue()).isEqualTo(IssueIa.ARRETE);
    }

    @Test
    void repondre_stoppedBeforeATool_writesNothing() {
        scenario.add(flux -> {
            arret.set(true);
            appeler("enregistrerSeries").accept(flux);
        });

        repondre();

        verify(catalogue, never()).executer(anyString(), anyString(), any());
    }

    @Test
    void repondre_modelThatKeepsCallingTools_isMadeToAnswer() {
        when(catalogue.executer(anyString(), anyString(), any())).thenReturn(new Issue("ok", null, false));
        for (int i = 0; i < 11; i++)
            scenario.add(appeler("lireSeances"));
        scenario.add(dire("Bon."));

        assertThat(repondre()).isEqualTo("Bon.");

        assertThat(demandes.getLast().parameters().toolChoice()).isEqualTo(ToolChoice.NONE);
    }

    private String repondre() {
        return moteur.repondre(new DemandeCoach(List.of(UserMessage.from("8 à 80")), TOUR, UsageIa.CHAT, ecoute,
                arret::get));
    }

    private AppelIa mesuree() {
        ArgumentCaptor<AppelIa> appel = ArgumentCaptor.forClass(AppelIa.class);
        verify(mesure).noter(appel.capture());
        return appel.getValue();
    }

    private static Consumer<StreamingChatResponseHandler> dire(String... morceaux) {
        return flux -> {
            for (String morceau : morceaux)
                morceau(flux, morceau);
            flux.onCompleteResponse(reponse(AiMessage.from(String.join("", morceaux))));
        };
    }

    private static Consumer<StreamingChatResponseHandler> appeler(String... outils) {
        List<ToolExecutionRequest> appels = new ArrayList<>();
        for (String outil : outils) {
            appels.add(ToolExecutionRequest.builder().id(outil).name(outil).arguments("{}").build());
        }
        return flux -> flux.onCompleteResponse(reponse(AiMessage.from(appels)));
    }

    private static void morceau(StreamingChatResponseHandler flux, String texte) {
        flux.onPartialResponse(new PartialResponse(texte), new PartialResponseContext(mock(StreamingHandle.class)));
    }

    private static ChatResponse reponse(AiMessage message) {
        return ChatResponse.builder().aiMessage(message)
                .metadata(OpenAiChatResponseMetadata.builder().rawServerSentEvents(List.of(
                        new ServerSentEvent(null, "{\"choices\":[]}"),
                        new ServerSentEvent(null, "{\"usage\":{\"prompt_tokens\":1200,\"completion_tokens\":40,"
                                + "\"prompt_tokens_details\":{\"cached_tokens\":1000},\"cost\":0.00012}}")))
                        .build())
                .build();
    }

    private static final class Journal implements Ecoute {

        private final List<String> evenements = new ArrayList<>();

        @Override
        public synchronized void outil(String nom) {
            evenements.add("outil:" + nom);
        }

        @Override
        public synchronized void texte(String morceau) {
            evenements.add("texte:" + morceau);
        }

        @Override
        public synchronized void action(ActionDto action) {
            evenements.add("action:" + action.id());
        }
    }
}
