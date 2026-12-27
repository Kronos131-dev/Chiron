package com.kronos.chiron.coach.tools;

import com.kronos.chiron.core.exceptions.ChironTechnicalException;
import com.kronos.chiron.coach.dto.ActionDto;
import com.kronos.chiron.coach.model.Origine;
import com.kronos.chiron.coach.service.ActionCoachService;
import com.kronos.chiron.coach.tools.Acces.Nature;
import com.kronos.chiron.coach.tools.CatalogueOutils.Issue;
import com.kronos.chiron.coach.tools.Resultat.Carte;
import com.kronos.chiron.coach.tools.Resultat.Vue;
import com.kronos.chiron.core.exceptions.ErrorFactory;
import dev.langchain4j.agent.tool.P;
import dev.langchain4j.agent.tool.Tool;
import dev.langchain4j.agent.tool.ToolMemoryId;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;
import org.springframework.transaction.PlatformTransactionManager;
import org.springframework.transaction.TransactionDefinition;
import org.springframework.transaction.support.SimpleTransactionStatus;

import java.util.List;
import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.times;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

class CatalogueOutilsTest {

    private static final Tour COACH = Tour.duCoach(7L, 42L, "cle-1", false);
    private static final Tour ASSISTANT = Tour.deLAssistant(7L);
    private static final byte[] IMAGE = {1, 2, 3};

    private final ActionCoachService actions = mock(ActionCoachService.class);
    private final PlatformTransactionManager transactions = mock(PlatformTransactionManager.class);
    private final OutilsDeTest outils = new OutilsDeTest();

    private CatalogueOutils catalogue;

    @BeforeEach
    void setUp() {
        when(transactions.getTransaction(any())).thenAnswer(appel -> new SimpleTransactionStatus());
        when(actions.dejaFaite(any(), anyString())).thenReturn(Optional.empty());
        when(actions.noter(any(), anyString(), anyString(), any()))
                .thenReturn(new ActionDto(5L, "ecrire", "Écrit", List.of(), true, false));
        catalogue = new CatalogueOutils(List.of(outils), actions, transactions);
    }

    @Test
    void executer_reading_runsInAReadOnlyTransactionAndLogsNoAction() {
        Issue issue = catalogue.executer("lire", "{\"texte\": \"bonjour\"}", COACH);

        assertThat(issue).isEqualTo(new Issue("bonjour lu par 7", null, false));
        ArgumentCaptor<TransactionDefinition> transaction = ArgumentCaptor.forClass(TransactionDefinition.class);
        verify(transactions).getTransaction(transaction.capture());
        assertThat(transaction.getValue().isReadOnly()).isTrue();
        verify(actions, never()).noter(any(), any(), any(), any());
    }

    @Test
    void executer_writing_givesTheNumberOfTheAction() {
        Issue issue = catalogue.executer("ecrire", "{\"texte\": \"x\"}", COACH);

        assertThat(issue.texte()).startsWith("x écrit").contains("#5", "annulable");
        assertThat(issue.action().id()).isEqualTo(5L);
    }

    @Test
    void executer_sameWritingWithOtherSpacing_isRecognisedAndNotRunAgain() {
        catalogue.executer("ecrire", "{\"texte\": \"x\"}", COACH);
        ArgumentCaptor<String> empreinte = ArgumentCaptor.forClass(String.class);
        verify(actions).noter(any(), eq("ecrire"), empreinte.capture(), any());
        when(actions.dejaFaite(COACH, empreinte.getValue()))
                .thenReturn(Optional.of(new ActionDto(5L, "ecrire", "Écrit", List.of(), true, false)));

        Issue issue = catalogue.executer("ecrire", "{ \"texte\" : \"x\" }", COACH);

        assertThat(issue.erreur()).isFalse();
        assertThat(issue.texte()).contains("#5");
        assertThat(outils.ecritures).isEqualTo(1);
    }

    // WHY: découper une vidéo prend des secondes. La connexion à la base doit être rendue avant.
    @Test
    void executer_pictures_areMadeOnceTheTransactionIsOver() {
        Issue issue = catalogue.executer("montrer", "{}", ASSISTANT);

        assertThat(issue.erreur()).isFalse();
        assertThat(issue.texte()).isEqualTo("Vidéo #12\nPlanche 1");
        assertThat(issue.images()).containsExactly(IMAGE);
    }

    @Test
    void executer_picturesThatFail_explainWhy() {
        assertThat(catalogue.executer("echouerAMontrer", "{}", ASSISTANT))
                .isEqualTo(new Issue("Cette vidéo n'a pas pu être lue.", null, true));
    }

    @Test
    void executer_businessRefusal_explainsItselfAndRollsBack() {
        Issue issue = catalogue.executer("refuser", "{}", COACH);

        assertThat(issue).isEqualTo(new Issue("Aucune séance en cours", null, true));
        verify(transactions, times(1)).rollback(any());
    }

    @Test
    void executer_unexpectedFailure_keepsTheDetailsInOurLogs() {
        Issue issue = catalogue.executer("casser", "{}", COACH);

        assertThat(issue.erreur()).isTrue();
        assertThat(issue.texte()).doesNotContain("select");
    }

    @Test
    void executer_unreadableArguments_isAnError() {
        assertThat(catalogue.executer("compter", "{\"nombre\": \"beaucoup\"}", COACH).erreur()).isTrue();
        assertThat(catalogue.executer("compter", "{\"nombre\": ", COACH).erreur()).isTrue();
        assertThat(catalogue.executer("compter", "{\"nombre\": 2}", COACH).texte()).isEqualTo("2");
    }

    @Test
    void executer_toolReservedToAnotherOrigin_isUnknown() {
        assertThat(catalogue.executer("reserve", "{}", COACH).erreur()).isTrue();
        assertThat(catalogue.executer("reserve", "{}", ASSISTANT).erreur()).isFalse();
        assertThat(catalogue.executer("inexistant", "{}", COACH).erreur()).isTrue();
        assertThat(catalogue.executer(null, "{}", COACH).erreur()).isTrue();
    }

    @Test
    void executer_hugeAnswer_isCutForTheCoachAndSaysSo() {
        assertThat(catalogue.executer("bavarder", "{}", COACH).texte()).hasSizeLessThan(12_200).contains("coupée");
        assertThat(catalogue.executer("bavarder", "{}", ASSISTANT).texte()).hasSize(20_000);
    }

    // WHY: la liste des outils ouvre chaque demande. Un ordre qui change vide le cache du fournisseur.
    @Test
    void pour_anyOrigin_isAlwaysInTheSameOrder() {
        assertThat(catalogue.pour(Origine.ASSISTANT)).extracting(CatalogueOutils.Outil::nom).isSorted()
                .contains("reserve");
        assertThat(catalogue.pour(Origine.COACH)).extracting(CatalogueOutils.Outil::nom).isSorted()
                .doesNotContain("reserve");
    }

    @Test
    void newCatalogue_twoToolsWithTheSameName_refusesToStart() {
        assertThatThrownBy(() -> new CatalogueOutils(List.of(outils, new OutilsDeTest()), actions, transactions))
                .isInstanceOf(ChironTechnicalException.class);
    }

    class OutilsDeTest implements Outillage {

        private int ecritures;

        @Tool("Lit")
        @Acces(value = Nature.LECTURE, titre = "Lire")
        Resultat lire(@ToolMemoryId Tour tour, @P("texte") String texte) {
            return Resultat.lu(texte + " lu par " + tour.utilisateurId());
        }

        @Tool("Écrit")
        @Acces(value = Nature.ECRITURE, titre = "Écrire")
        Resultat ecrire(@P("texte") String texte) {
            ecritures++;
            return Resultat.ecrit(texte + " écrit", new Carte("Écrit", List.of()), null);
        }

        @Tool("Refuse")
        @Acces(value = Nature.ECRITURE, titre = "Refuser")
        Resultat refuser() {
            throw ErrorFactory.conflict("Aucune séance en cours");
        }

        @Tool("Casse")
        @Acces(value = Nature.LECTURE, titre = "Casser")
        Resultat casser() {
            throw new IllegalStateException("select * from utilisateur");
        }

        @Tool("Compte")
        @Acces(value = Nature.LECTURE, titre = "Compter")
        Resultat compter(@P("nombre") Integer nombre) {
            return Resultat.lu(String.valueOf(nombre));
        }

        @Tool("Bavarde")
        @Acces(value = Nature.LECTURE, titre = "Bavarder")
        Resultat bavarder() {
            return Resultat.lu("a".repeat(20_000));
        }

        @Tool("Montre")
        @Acces(value = Nature.LECTURE, titre = "Montrer")
        Resultat montrer() {
            return Resultat.montre("Vidéo #12", () -> {
                verify(transactions).commit(any());
                return new Vue("Planche 1", List.of(IMAGE));
            });
        }

        @Tool("Échoue à montrer")
        @Acces(value = Nature.LECTURE, titre = "Échouer à montrer")
        Resultat echouerAMontrer() {
            return Resultat.montre("Vidéo #12", () -> {
                throw ErrorFactory.unprocessableEntity("Cette vidéo n'a pas pu être lue.");
            });
        }

        @Tool("Réservé")
        @Acces(value = Nature.LECTURE, titre = "Réservé", pour = Origine.ASSISTANT)
        Resultat reserve() {
            return Resultat.lu("ok");
        }
    }
}
