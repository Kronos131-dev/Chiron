package com.kronos.chiron.seance.service.impl;

import com.kronos.chiron.core.ia.DemandeStructuree;
import com.kronos.chiron.core.ia.ModeleStructure;
import com.kronos.chiron.core.ia.service.MesureIa;
import com.kronos.chiron.utilisateur.model.Utilisateur;
import com.kronos.chiron.utilisateur.persistence.UtilisateurRepository;
import com.kronos.chiron.exercice.persistence.ExerciceDefinitionRepository;
import com.kronos.chiron.exercice.persistence.NomExercice;
import com.kronos.chiron.seance.dto.ActionSeanceDto;
import com.kronos.chiron.seance.dto.CommandeSeanceDto;
import com.kronos.chiron.seance.dto.CommandeSeanceRequest;
import com.kronos.chiron.seance.dto.ExerciceDto;
import com.kronos.chiron.seance.dto.ExerciceEnCoursDto;
import com.kronos.chiron.seance.dto.MeilleureSerieDto;
import com.kronos.chiron.seance.dto.PassagePrecedentDto;
import com.kronos.chiron.seance.dto.SerieDto;
import com.kronos.chiron.seance.dto.SerieEnCoursDto;
import com.kronos.chiron.seance.model.TypeActionSeance;
import com.kronos.chiron.seance.persistence.ExerciceRepository;
import com.kronos.chiron.seance.service.PassagePrecedentService;
import com.kronos.chiron.seance.service.impl.CommandeSeanceServiceImpl.Action;
import com.kronos.chiron.seance.service.impl.CommandeSeanceServiceImpl.Reponse;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;
import org.junit.jupiter.params.provider.MethodSource;
import org.mockito.ArgumentCaptor;

import java.time.Clock;
import java.time.Instant;
import java.time.LocalDateTime;
import java.time.ZoneOffset;
import java.util.List;
import java.util.Optional;
import java.util.stream.Stream;

import static com.kronos.chiron.seance.model.TypeActionSeance.AJOUTER_EXERCICE;
import static com.kronos.chiron.seance.model.TypeActionSeance.AJOUTER_SERIES;
import static com.kronos.chiron.seance.model.TypeActionSeance.CORRIGER_SERIE;
import static com.kronos.chiron.seance.model.TypeActionSeance.LIER;
import static com.kronos.chiron.seance.model.TypeActionSeance.RETIRER_SERIE;
import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.clearInvocations;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.times;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

class CommandeSeanceServiceTest {

    private final ModeleStructure modele = mock(ModeleStructure.class);
    private final MesureIa mesure = mock(MesureIa.class);
    private final UtilisateurRepository utilisateurs = mock(UtilisateurRepository.class);
    private final ExerciceDefinitionRepository definitions = mock(ExerciceDefinitionRepository.class);
    private final ExerciceRepository exercices = mock(ExerciceRepository.class);
    private final PassagePrecedentService passages = mock(PassagePrecedentService.class);
    private final CommandeSeanceServiceImpl service = new CommandeSeanceServiceImpl(modele, mesure, utilisateurs,
            definitions, exercices, passages,
            Clock.fixed(Instant.parse("2026-12-23T12:00:00Z"), ZoneOffset.UTC));

    @BeforeEach
    void setUp() {
        when(definitions.findNoms()).thenReturn(
                List.of(new NomExercice(825L, "Extension triceps poulie haute", "Triceps Pushdown"),
                        new NomExercice(746L, "Curl poulie", "Cable Curl")));
        when(utilisateurs.findByUsername("alice"))
                .thenReturn(Optional.of(Utilisateur.builder().id(7L).username("alice").build()));
        when(exercices.findHabitudes(any(), any(), any())).thenReturn(List.of(746L, 9999L));
    }

    @Test
    void comprendre_twoExercisesInSuperset_areBothFoundAndLinked() {
        repond(ajout(1, "AUCUN", -1), ajout(2, "SUPERSET", 2));

        List<ActionSeanceDto> actions = comprendre().actions();

        assertThat(actions).extracting(ActionSeanceDto::definitionId).containsExactly(825L, 746L);
        assertThat(actions.get(0).lien()).isNull();
        assertThat(actions.get(1)).satisfies(a -> {
            assertThat(a.lien()).isEqualTo("SUPERSET");
            assertThat(a.avec()).isEqualTo(2);
            assertThat(a.nom()).isEqualTo("Curl poulie");
        });
    }

    @Test
    void comprendre_whatWasNotSaid_staysEmpty() {
        repond(action(CORRIGER_SERIE, 1, "AUCUN", -1, -1, 9, -1));

        assertThat(comprendre().actions()).singleElement().satisfies(a -> {
            assertThat(a.serie()).isNull();
            assertThat(a.poids()).isNull();
            assertThat(a.reps()).isEqualTo(9);
        });
    }

    @ParameterizedTest
    @MethodSource("impossibles")
    void comprendre_impossibleAnswerTwice_failsInsteadOfGuessing(Action impossible) {
        repond(impossible);

        assertThatThrownBy(this::comprendre).hasMessageContaining("comprise");
        verify(modele, times(2)).demander(any(), eq(Reponse.class));
    }

    static Stream<Action> impossibles() {
        return Stream.of(
                action(AJOUTER_SERIES, 5, "AUCUN", -1, -1, 8, 80),
                action(AJOUTER_SERIES, 1, "AUCUN", -1, -1, 8, 4000),
                action(CORRIGER_SERIE, 1, "AUCUN", -1, 7, 8, 80),
                action(RETIRER_SERIE, 1, "AUCUN", -1, 3, -1, -1),
                action(LIER, 1, "SUPERSET", 1, -1, -1, -1),
                ajout(3, "AUCUN", -1),
                ajout(1, "SUPERSET", 2));
    }

    @Test
    void comprendre_secondAnswerCoherent_isKept() {
        when(modele.demander(any(), eq(Reponse.class))).thenReturn(
                new Reponse(false, "", List.of(action(AJOUTER_SERIES, 4, "AUCUN", -1, -1, 8, 80))),
                new Reponse(false, "", List.of(action(AJOUTER_SERIES, 1, "AUCUN", -1, -1, 8, 80))));

        assertThat(comprendre().actions()).singleElement().satisfies(a -> assertThat(a.cible()).isEqualTo(1));
    }

    @Test
    void comprendre_questionTheModelCanAnswer_carriesTheAnswer() {
        when(modele.demander(any(), eq(Reponse.class))).thenReturn(new Reponse(true, " Trois minutes. ", List.of()));

        CommandeSeanceDto reponse = comprendre();

        assertThat(reponse.question()).isTrue();
        assertThat(reponse.reponse()).isEqualTo("Trois minutes.");
        assertThat(reponse.actions()).isEmpty();
    }

    @Test
    void comprendre_questionBeyondTheSession_leavesTheAnswerToTheCoach() {
        when(modele.demander(any(), eq(Reponse.class))).thenReturn(new Reponse(true, " ", List.of()));

        assertThat(comprendre().reponse()).isNull();
    }

    @Test
    void comprendre_actionsWithAComment_keepsOnlyTheActions() {
        when(modele.demander(any(), eq(Reponse.class)))
                .thenReturn(new Reponse(true, "Bravo", List.of(ajout(1, "AUCUN", -1))));

        assertThat(comprendre()).satisfies(c -> {
            assertThat(c.question()).isFalse();
            assertThat(c.reponse()).isNull();
        });
    }

    @ParameterizedTest
    @CsvSource({"triceps pushdown,false", "extension poulie,false", "extention triceps,false", "pompes,true",
            "'',true"})
    void comprendre_exerciseFarFromTheWordsSaid_isFlagged(String dit, boolean douteux) {
        repond(new Action(AJOUTER_EXERCICE, dit, 1, -1, "AUCUN", -1, -1, -1, -1, -1, false));

        assertThat(comprendre().actions()).singleElement().satisfies(a -> assertThat(a.douteux()).isEqualTo(douteux));
    }

    @Test
    void comprendre_exerciseCreatedSinceTheLastPhrase_isKnown() {
        repond(ajout(1, "AUCUN", -1));
        comprendre();
        when(definitions.findNoms()).thenReturn(List.of(new NomExercice(900L, "Nouveau", "New")));

        assertThat(comprendre().actions()).extracting(ActionSeanceDto::definitionId).containsExactly(900L);
    }

    @Test
    void comprendre_givesTheModelTheLastTimeAndTheAdviceOnScreen() {
        repond(ajout(1, "AUCUN", -1));
        ExerciceDto derniere = new ExerciceDto(1L, "Développé couché", null, 12L,
                List.of(serie(8, 97.5), serie(7, 97.5)), null, null, null, null, false, null, 1);
        when(passages.dernierPassage("alice", 12L)).thenReturn(Optional.of(
                new PassagePrecedentDto(LocalDateTime.parse("2026-12-20T18:00:00"), derniere, 105, 121.4, 0)));

        service.comprendre("alice", new CommandeSeanceRequest("je mets combien ?", 1,
                List.of(new ExerciceEnCoursDto("Développé couché", null, null, List.of(), 12L)), "Monte à 100 kg",
                "en", null));

        ArgumentCaptor<DemandeStructuree> demande = ArgumentCaptor.forClass(DemandeStructuree.class);
        verify(modele).demander(demande.capture(), eq(Reponse.class));
        assertThat(demande.getValue().texte()).contains("le 2026-12-20 : 8 x 97.5 kg, 7 x 97.5 kg.",
                "jamais notée : 105.0 kg", "une répétition : 121 kg", "CONSEIL : Monte à 100 kg", "anglais");
    }

    @Test
    void comprendre_onAMachine_givesTheModelTheGymOfTheDayFirst() {
        repond(ajout(1, "AUCUN", -1));
        PassagePrecedentDto ici = passageDe("2026-09-20T18:00:00", 45, 2L, null, null);
        when(passages.dernierPassage("alice", 746L)).thenReturn(Optional.of(passageDe("2026-12-20T18:00:00", 60, 1L,
                List.of(ici), new MeilleureSerieDto(80, 8, 1, false, LocalDateTime.parse("2026-12-15T18:00:00"), 1L))));

        assertThat(texteEnvoyeDans(2L)).contains("Dans la salle du jour : Dernière fois", "le 2026-09-20 : 8 x 45.0 kg",
                "toutes salles confondues : 8 x 80.0 kg, le 2026-12-15");
        assertThat(texteEnvoyeDans(3L)).contains("Jamais fait dans la salle du jour. Dans une autre salle",
                "le 2026-12-20 : 8 x 60.0 kg");
        assertThat(texteEnvoyeDans(null)).contains("le 2026-12-20 : 8 x 60.0 kg").doesNotContain("salle du jour");
    }

    private String texteEnvoyeDans(Long salleId) {
        clearInvocations(modele);
        service.comprendre("alice", new CommandeSeanceRequest("je mets combien ?", 1,
                List.of(new ExerciceEnCoursDto("Curl poulie", null, null, List.of(), 746L)), null, null, salleId));
        ArgumentCaptor<DemandeStructuree> demande = ArgumentCaptor.forClass(DemandeStructuree.class);
        verify(modele).demander(demande.capture(), eq(Reponse.class));
        return demande.getValue().texte();
    }

    private static PassagePrecedentDto passageDe(String quand, double poids, Long salleId,
            List<PassagePrecedentDto> parSalle, MeilleureSerieDto mieux) {
        ExerciceDto exercice = new ExerciceDto(1L, "Curl poulie", null, 746L, List.of(serie(8, poids)), null, null,
                null, null, false, null, 1);
        return new PassagePrecedentDto(LocalDateTime.parse(quand), exercice, poids, poids, 0, salleId, parSalle,
                mieux);
    }

    @Test
    void comprendre_givesTheModelTheSessionAndTheHabits() {
        repond(ajout(1, "AUCUN", -1));

        comprendre();

        ArgumentCaptor<DemandeStructuree> demande = ArgumentCaptor.forClass(DemandeStructuree.class);
        verify(modele).demander(demande.capture(), eq(Reponse.class));
        assertThat(demande.getValue().texte()).contains("1 Développé couché : 8 x 100.0 kg faite, 8 x 100.0 kg à faire",
                "HABITUDES : 2\n", "PHRASE : ajoute");
        assertThat(demande.getValue().consigne())
                .contains("1 Extension triceps poulie haute | Triceps Pushdown\n2 Curl");
    }

    private CommandeSeanceDto comprendre() {
        return service.comprendre("alice", new CommandeSeanceRequest("ajoute", 1, List.of(new ExerciceEnCoursDto(
                "Développé couché", null, null,
                List.of(new SerieEnCoursDto(100.0, 8, true), new SerieEnCoursDto(100.0, 8, false)), null)), null,
                null, null));
    }

    private static SerieDto serie(int reps, double poids) {
        return new SerieDto(poids, reps, null, List.of(), null, null, null, null, null, null);
    }

    private void repond(Action... actions) {
        when(modele.demander(any(), eq(Reponse.class)))
                .thenReturn(new Reponse(false, "", List.of(actions)));
    }

    private static Action ajout(int numero, String lien, int avec) {
        return new Action(AJOUTER_EXERCICE, "dit", numero, -1, lien, avec, -1, -1, -1, -1, false);
    }

    private static Action action(TypeActionSeance type, int cible, String lien, int avec, int serie, int reps,
            double poids) {
        return new Action(type, "", 0, cible, lien, avec, serie, -1, reps, poids, true);
    }
}
