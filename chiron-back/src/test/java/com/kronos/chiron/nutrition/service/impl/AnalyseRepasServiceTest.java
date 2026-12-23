package com.kronos.chiron.nutrition.service.impl;

import com.kronos.chiron.core.ia.ModeleStructure;
import com.kronos.chiron.nutrition.dto.AnalyseRepasRequest;
import com.kronos.chiron.nutrition.dto.LigneAnalyseeDto;
import com.kronos.chiron.nutrition.model.Aliment;
import com.kronos.chiron.nutrition.model.SourceAliment;
import com.kronos.chiron.nutrition.persistence.AlimentRepository;
import com.kronos.chiron.nutrition.service.RechercheAliments;
import com.kronos.chiron.nutrition.service.impl.AnalyseRepasServiceImpl.Ligne;
import com.kronos.chiron.nutrition.service.impl.AnalyseRepasServiceImpl.Reponse;
import com.kronos.chiron.utilisateur.model.Utilisateur;
import com.kronos.chiron.utilisateur.persistence.UtilisateurRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

import java.util.List;
import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyInt;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;

class AnalyseRepasServiceTest {

    private final ModeleStructure modele = mock(ModeleStructure.class);
    private final AlimentRepository aliments = mock(AlimentRepository.class);
    private final RechercheAliments recherche = mock(RechercheAliments.class);
    private final UtilisateurRepository utilisateurs = mock(UtilisateurRepository.class);
    private final AnalyseRepasServiceImpl service = new AnalyseRepasServiceImpl(modele, aliments, recherche,
            utilisateurs);

    @BeforeEach
    void setUp() {
        when(utilisateurs.findByUsername("athlete"))
                .thenReturn(Optional.of(Utilisateur.builder().id(7L).username("athlete").build()));
        when(aliments.findBySourceAndArchiveFalseOrderById(SourceAliment.CIQUAL))
                .thenReturn(List.of(aliment(31, "Riz blanc, cru", SourceAliment.CIQUAL)));
        when(recherche.chercher(any(), any(), any(), anyInt())).thenReturn(List.of());
    }

    @Test
    void analyser_numberFromTheTable_givesThatFood() {
        repond(new Ligne("riz", 1, 80, "brut", false, 0, 0, 0, 0));

        assertThat(analyser()).singleElement().satisfies(l -> {
            assertThat(l.aliment().id()).isEqualTo(31L);
            assertThat(l.estimation()).isNull();
        });
    }

    @Test
    void analyser_numberOutsideTheTable_isAnEstimateNotAWrongFood() {
        repond(new Ligne("feta", 999, 60, "brut", true, 5000, 14, 4, 21));

        assertThat(analyser()).singleElement().satisfies(l -> {
            assertThat(l.aliment()).isNull();
            assertThat(l.estimation().kcal()).isEqualTo(900);
        });
    }

    @Test
    void analyser_packagedProductAlreadyScanned_isRecognised() {
        when(recherche.chercher(eq("Snickers"), eq(7L), any(), anyInt()))
                .thenReturn(List.of(aliment(90, "Snickers", SourceAliment.OPEN_FOOD_FACTS)));
        repond(new Ligne("Snickers", 0, 50, "emballe", true, 480, 8, 60, 24));

        assertThat(analyser()).singleElement().satisfies(l -> {
            assertThat(l.aliment().id()).isEqualTo(90L);
            assertThat(l.aScanner()).isFalse();
        });
    }

    @Test
    void analyser_unknownPackagedProduct_asksForAScan() {
        repond(new Ligne("Lasagnes", 0, 300, "emballe", true, 150, 8, 14, 7));

        assertThat(analyser()).singleElement().satisfies(l -> assertThat(l.aScanner()).isTrue());
    }

    @Test
    void analyser_photoWithoutAnyFigure_marksQuantitiesAsEstimated() {
        repond(new Ligne("riz", 1, 100, "brut", false, 0, 0, 0, 0));

        assertThat(service.analyser("athlete", new AnalyseRepasRequest("avec de l'huile", "data:image/png;base64,AA")))
                .singleElement().satisfies(l -> assertThat(l.quantiteEstimee()).isTrue());
    }

    @Test
    void analyser_nothingGiven_isRefused() {
        assertThatThrownBy(() -> service.analyser("athlete", new AnalyseRepasRequest(" ", null)))
                .hasMessageContaining("photo");
    }

    private void repond(Ligne... lignes) {
        when(modele.demander(any(), any(), any(), any(), eq(Reponse.class))).thenReturn(new Reponse(List.of(lignes)));
    }

    private List<LigneAnalyseeDto> analyser() {
        return service.analyser("athlete", new AnalyseRepasRequest("mon repas", null));
    }

    private static Aliment aliment(long id, String nom, SourceAliment source) {
        return Aliment.builder().id(id).nom(nom).source(source).build();
    }
}
