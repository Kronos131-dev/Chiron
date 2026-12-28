package com.kronos.chiron.nutrition.service.impl;

import com.kronos.chiron.nutrition.dto.AjoutDto;
import com.kronos.chiron.nutrition.dto.AjoutRepasRequest;
import com.kronos.chiron.nutrition.dto.AlimentDto;
import com.kronos.chiron.nutrition.dto.ConsommationDto;
import com.kronos.chiron.nutrition.dto.FourchetteDto;
import com.kronos.chiron.nutrition.dto.JourneeDto;
import com.kronos.chiron.nutrition.dto.LigneAnalyseeDto;
import com.kronos.chiron.nutrition.dto.LigneRequest;
import com.kronos.chiron.nutrition.dto.MacrosDto;
import com.kronos.chiron.nutrition.dto.NouvelAlimentRequest;
import com.kronos.chiron.nutrition.dto.OracleRequest;
import com.kronos.chiron.nutrition.dto.QuestionRepasDto;
import com.kronos.chiron.nutrition.dto.RepasAnalyseDto;
import com.kronos.chiron.nutrition.dto.RepasDecrit;
import com.kronos.chiron.nutrition.dto.RepasNoteDto;
import com.kronos.chiron.nutrition.model.Aliment;
import com.kronos.chiron.nutrition.model.MomentRepas;
import com.kronos.chiron.nutrition.model.SourceAliment;
import com.kronos.chiron.nutrition.model.UniteMenagere;
import com.kronos.chiron.nutrition.service.AlimentService;
import com.kronos.chiron.nutrition.service.AnalyseRepasService;
import com.kronos.chiron.nutrition.service.JournalAlimentaireService;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;

import java.time.Clock;
import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneId;
import java.util.List;
import java.util.Optional;
import java.util.stream.IntStream;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;

class OracleServiceTest {

    private static final String MOI = "athlete";
    private static final LocalDate JEUDI = LocalDate.of(2026, 12, 24);
    private static final AlimentDto RIZ = AlimentDto
            .de(Aliment.builder().id(248L).nom("Riz blanc, cru").source(SourceAliment.CIQUAL).kcal(350).build());

    private final AnalyseRepasService analyse = mock(AnalyseRepasService.class);
    private final AlimentService aliments = mock(AlimentService.class);
    private final JournalAlimentaireService journal = mock(JournalAlimentaireService.class);
    private final Clock clock = Clock.fixed(Instant.parse("2026-12-24T12:00:00Z"), ZoneId.of("Europe/Paris"));
    private final OracleServiceImpl oracle = new OracleServiceImpl(analyse, aliments, journal, clock);

    @BeforeEach
    void setUp() {
        when(journal.dejaAjoute(any(), any(), any())).thenReturn(Optional.empty());
        when(journal.ajouter(eq(MOI), any())).thenAnswer(i -> notees(i.getArgument(1)));
        when(journal.remplacer(eq(MOI), any(), any())).thenAnswer(i -> notees(i.getArgument(2)));
    }

    @Test
    void noter_meal_isSavedWithItsRangeAndQuestion() {
        QuestionRepasDto question = new QuestionRepasDto("Avec de l'huile ?", List.of());
        lit(new RepasAnalyseDto(List.of(riz(80).toBuilder().quantiteEstimee(true)
                .fourchette(new FourchetteDto(60, 100)).cuitG(200.0).build()), question));

        RepasNoteDto note = oracle.noter(MOI, demande("riz curry"));

        assertThat(note.question()).isEqualTo(question);
        assertThat(note.lignes()).singleElement().satisfies(l -> {
            assertThat(l.consommation().quantiteG()).isEqualTo(80);
            assertThat(l.fourchette()).isEqualTo(new FourchetteDto(60, 100));
            assertThat(l.cuitG()).isEqualTo(200);
        });
    }

    @Test
    void noter_sameKeyTwice_returnsTheSavedMealWithoutAnalysingAgain() {
        AjoutDto deja = notees(new AjoutRepasRequest("cle", JEUDI, MomentRepas.DINER,
                List.of(new LigneRequest(248L, 80.0, null, null)), null, null, null));
        when(journal.dejaAjoute(MOI, JEUDI, "cle")).thenReturn(Optional.of(deja));

        assertThat(oracle.noter(MOI, demande("80 g de riz")).lignes()).hasSize(1);

        verifyNoInteractions(analyse);
        verify(journal, never()).ajouter(any(), any());
    }

    @Test
    void dejaNote_mealSavedAfterThePhoneGaveUp_isGivenBackWithoutAnalysing() {
        AjoutDto deja = notees(new AjoutRepasRequest("cle", JEUDI, MomentRepas.DINER,
                List.of(new LigneRequest(248L, 80.0, null, null)), null, null, null));
        when(journal.dejaAjoute(MOI, "cle")).thenReturn(Optional.of(deja));
        when(journal.dejaAjoute(MOI, "autre")).thenReturn(Optional.empty());

        assertThat(oracle.dejaNote(MOI, "cle")).get().satisfies(n -> assertThat(n.lignes()).hasSize(1));
        assertThat(oracle.dejaNote(MOI, "autre")).isEmpty();
        verifyNoInteractions(analyse);
    }

    @Test
    void noter_momentAndDaySaidInTheSentence_winOverTheScreen() {
        lit(new RepasAnalyseDto(List.of(riz(80)), null));

        oracle.noter(MOI, demande("hier midi, 80 g de riz"));

        assertThat(ajoute()).satisfies(a -> {
            assertThat(a.jour()).isEqualTo(JEUDI.minusDays(1));
            assertThat(a.moment()).isEqualTo(MomentRepas.DEJEUNER);
        });
    }

    @Test
    void noter_estimatedDish_isCreatedFirst() {
        AlimentDto cree = AlimentDto.de(Aliment.builder().id(900L).nom("Burger").build());
        when(aliments.creer(MOI, new NouvelAlimentRequest("Burger", 260.0, 13.0, 20.0, 14.0, null, null, true)))
                .thenReturn(cree);
        lit(new RepasAnalyseDto(List.of(LigneAnalyseeDto.builder().nom("Burger").quantiteG(350)
                .estimation(new MacrosDto(260, 13, 20, 14)).build()), null));

        oracle.noter(MOI, demande("un burger"));

        assertThat(ajoute().lignes()).singleElement().satisfies(l -> assertThat(l.alimentId()).isEqualTo(900L));
    }

    @Test
    void noter_correction_replacesTheSameMealAtTheSameMoment() {
        ConsommationDto ancienne = consommation(41, 200, MomentRepas.PETIT_DEJEUNER);
        when(journal.journee(MOI, JEUDI)).thenReturn(journee(List.of(ancienne)));
        lit(new RepasAnalyseDto(List.of(riz(80)), null));

        oracle.noter(MOI, new OracleRequest("cle", JEUDI, MomentRepas.DINER, "80 g", null, List.of(41L), "fr"));

        ArgumentCaptor<RepasDecrit> decrit = ArgumentCaptor.forClass(RepasDecrit.class);
        verify(analyse).observer(eq(MOI), decrit.capture());
        assertThat(decrit.getValue().notes()).containsExactly(ancienne);
        verify(journal).remplacer(eq(MOI), eq(List.of(41L)), any());
        verify(journal, never()).ajouter(any(), any());
    }

    @Test
    void noter_correctionOfAMealAlreadyRemoved_isRefusedBeforeAnyAnalysis() {
        when(journal.journee(MOI, JEUDI)).thenReturn(journee(List.of()));

        assertThatThrownBy(() -> oracle.noter(MOI,
                new OracleRequest("cle", JEUDI, MomentRepas.DINER, "80 g", null, List.of(41L), "fr")))
                .hasMessageContaining("changé");
        verifyNoInteractions(analyse);
    }

    @Test
    void noter_nothingRecognised_writesNothing() {
        when(journal.journee(MOI, JEUDI)).thenReturn(journee(List.of()));
        lit(new RepasAnalyseDto(List.of(), null));

        assertThat(oracle.noter(MOI, demande("il fait beau")).lignes()).isEmpty();

        verify(journal, never()).ajouter(any(), any());
    }

    @Test
    void noter_journalKeptAnotherReading_showsTheSavedLinesWithoutWrongDetails() {
        lit(new RepasAnalyseDto(List.of(riz(80).toBuilder().quantiteEstimee(true).build()), null));
        when(journal.ajouter(eq(MOI), any())).thenReturn(new AjoutDto(
                journee(List.of(consommation(1, 120, MomentRepas.DINER))), List.of(1L)));

        assertThat(oracle.noter(MOI, demande("riz curry")).lignes()).singleElement().satisfies(l -> {
            assertThat(l.consommation().quantiteG()).isEqualTo(120);
            assertThat(l.quantiteEstimee()).isFalse();
        });
    }

    private void lit(RepasAnalyseDto lu) {
        when(analyse.observer(eq(MOI), any())).thenReturn(lu);
    }

    private AjoutRepasRequest ajoute() {
        ArgumentCaptor<AjoutRepasRequest> ajout = ArgumentCaptor.forClass(AjoutRepasRequest.class);
        verify(journal).ajouter(eq(MOI), ajout.capture());
        return ajout.getValue();
    }

    private static OracleRequest demande(String texte) {
        return new OracleRequest("cle", JEUDI, MomentRepas.DINER, texte, null, null, "fr");
    }

    private static LigneAnalyseeDto riz(double grammes) {
        return LigneAnalyseeDto.builder().nom("Riz blanc, cru").aliment(RIZ).quantiteG(grammes).build();
    }

    private static AjoutDto notees(AjoutRepasRequest demande) {
        List<ConsommationDto> lignes = IntStream.range(0, demande.lignes().size())
                .mapToObj(i -> consommation(i + 1, demande.lignes().get(i).quantiteG(), demande.moment())).toList();
        return new AjoutDto(journee(lignes), lignes.stream().map(ConsommationDto::id).toList());
    }

    private static ConsommationDto consommation(long id, double grammes, MomentRepas moment) {
        return new ConsommationDto(id, moment, RIZ, grammes, UniteMenagere.G, grammes, MacrosDto.AUCUN, null, null,
                null, false);
    }

    private static JourneeDto journee(List<ConsommationDto> lignes) {
        return new JourneeDto(JEUDI, null, MacrosDto.AUCUN, lignes, List.of());
    }
}
