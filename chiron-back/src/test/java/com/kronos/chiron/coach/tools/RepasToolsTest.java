package com.kronos.chiron.coach.tools;

import com.kronos.chiron.nutrition.dto.AjoutDto;
import com.kronos.chiron.nutrition.dto.AjoutRepasRequest;
import com.kronos.chiron.nutrition.dto.AlimentDto;
import com.kronos.chiron.nutrition.dto.JourneeDto;
import com.kronos.chiron.nutrition.dto.MacrosDto;
import com.kronos.chiron.nutrition.dto.NouvelAlimentRequest;
import com.kronos.chiron.nutrition.model.SourceAliment;
import com.kronos.chiron.nutrition.service.AlimentService;
import com.kronos.chiron.nutrition.service.JournalAlimentaireService;
import com.kronos.chiron.nutrition.service.PeseeService;
import com.kronos.chiron.utilisateur.model.Utilisateur;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;

import java.time.Clock;
import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneId;
import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

class RepasToolsTest {

    private static final LocalDate JOUR = LocalDate.of(2026, 12, 23);

    private final AlimentService aliments = mock(AlimentService.class);
    private final JournalAlimentaireService journal = mock(JournalAlimentaireService.class);
    private final ToolUserResolver resolver = mock(ToolUserResolver.class);
    private final RepasTools outils = new RepasTools(aliments, journal, mock(PeseeService.class), resolver,
            Clock.fixed(Instant.parse("2026-12-23T12:00:00Z"), ZoneId.of("Europe/Paris")));

    @BeforeEach
    void setUp() {
        when(resolver.load("compte:7")).thenReturn(Utilisateur.builder().id(7L).username("athlete").build());
        when(aliments.chercher(eq("athlete"), any())).thenReturn(List.of());
        when(aliments.chercher(eq("athlete"), org.mockito.ArgumentMatchers.startsWith("Riz")))
                .thenReturn(List.of(aliment(31, "Riz blanc, cru")));
        when(journal.ajouter(any(), any())).thenReturn(new AjoutDto(
                new JourneeDto(JOUR, null, MacrosDto.AUCUN, List.of(), List.of()), List.of(1L)));
    }

    @Test
    void enregistrerRepas_rawFood_isRecordedUnderTheKnownFood() {
        outils.enregistrerRepas("compte:7", "dejeuner", List.of(brut("Riz blanc", 70)), null);

        AjoutRepasRequest envoye = envoye();
        assertThat(envoye.jour()).isEqualTo(JOUR);
        assertThat(envoye.lignes()).singleElement().satisfies(l -> {
            assertThat(l.alimentId()).isEqualTo(31L);
            assertThat(l.quantiteG()).isEqualTo(70);
        });
    }

    @Test
    void enregistrerRepas_cookedMassOnARawFood_isRefused() {
        String reponse = outils.enregistrerRepas("compte:7", "DEJEUNER", List.of(brut("Riz blanc cuit", 200)), null);

        assertThat(reponse).startsWith("Rien n'a été enregistré").contains("#31");
        verify(journal, never()).ajouter(any(), any());
    }

    @Test
    void enregistrerRepas_preparedDish_storesItsValuesPerHundredGrams() {
        when(aliments.creer(eq("athlete"), any())).thenReturn(aliment(90, "Lasagnes"));

        outils.enregistrerRepas("compte:7", "DINER",
                List.of(new AlimentMange("Lasagnes", 300.0, null, 450.0, 24.0, 42.0, 21.0, null)), null);

        ArgumentCaptor<NouvelAlimentRequest> cree = ArgumentCaptor.forClass(NouvelAlimentRequest.class);
        verify(aliments).creer(eq("athlete"), cree.capture());
        assertThat(cree.getValue().kcal()).isEqualTo(150);
        assertThat(cree.getValue().estime()).isTrue();
        assertThat(envoye().lignes().getFirst().alimentId()).isEqualTo(90L);
    }

    @Test
    void enregistrerRepas_oneUnknownFood_recordsNothingAtAll() {
        String reponse = outils.enregistrerRepas("compte:7", "DINER",
                List.of(brut("Riz blanc", 70), brut("Tartiflette", 300)), null);

        assertThat(reponse).contains("Tartiflette");
        verify(journal, never()).ajouter(any(), any());
    }

    @Test
    void enregistrerRepas_impossibleValues_areRefused() {
        String reponse = outils.enregistrerRepas("compte:7", "DINER",
                List.of(new AlimentMange("Huile", 10.0, null, 900.0, 0.0, 0.0, 100.0, null)), null);

        assertThat(reponse).contains("Valeurs impossibles");
    }

    private AjoutRepasRequest envoye() {
        ArgumentCaptor<AjoutRepasRequest> demande = ArgumentCaptor.forClass(AjoutRepasRequest.class);
        verify(journal).ajouter(eq("athlete"), demande.capture());
        return demande.getValue();
    }

    private static AlimentMange brut(String nom, double grammes) {
        return new AlimentMange(nom, grammes, null, null, null, null, null, null);
    }

    private static AlimentDto aliment(long id, String nom) {
        return new AlimentDto(id, nom, SourceAliment.CIQUAL, null, false, null, 350, 7, 77, 1, null, null, null,
                null);
    }
}
