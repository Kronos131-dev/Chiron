package com.kronos.chiron.nutrition.service.impl;

import com.kronos.chiron.core.ia.DemandeStructuree;
import com.kronos.chiron.core.ia.ModeleStructure;
import com.kronos.chiron.core.ia.service.MesureIa;
import com.kronos.chiron.nutrition.dto.AlimentDto;
import com.kronos.chiron.nutrition.dto.AnalyseRepasRequest;
import com.kronos.chiron.nutrition.dto.ConsommationDto;
import com.kronos.chiron.nutrition.dto.FourchetteDto;
import com.kronos.chiron.nutrition.dto.LigneAnalyseeDto;
import com.kronos.chiron.nutrition.dto.MacrosDto;
import com.kronos.chiron.nutrition.dto.RepasAnalyseDto;
import com.kronos.chiron.nutrition.dto.RepasDecrit;
import com.kronos.chiron.nutrition.dto.ReponseRepasDto;
import com.kronos.chiron.nutrition.model.Aliment;
import com.kronos.chiron.nutrition.model.Consommation;
import com.kronos.chiron.nutrition.model.EffetReponse;
import com.kronos.chiron.nutrition.model.MomentRepas;
import com.kronos.chiron.nutrition.model.SourceAliment;
import com.kronos.chiron.nutrition.model.UniteMenagere;
import com.kronos.chiron.nutrition.persistence.AlimentRepository;
import com.kronos.chiron.nutrition.persistence.ConsommationRepository;
import com.kronos.chiron.nutrition.service.AlimentService;
import com.kronos.chiron.nutrition.service.CiqualDeLaMigration;
import com.kronos.chiron.nutrition.service.HabitudesAlimentaires;
import com.kronos.chiron.nutrition.service.LectureRepas;
import com.kronos.chiron.nutrition.service.RechercheAliments;
import com.kronos.chiron.nutrition.service.TableCiqual;
import com.kronos.chiron.nutrition.service.impl.AnalyseRepasServiceImpl.Choix;
import com.kronos.chiron.nutrition.service.impl.AnalyseRepasServiceImpl.Observation;
import com.kronos.chiron.nutrition.service.impl.AnalyseRepasServiceImpl.Question;
import com.kronos.chiron.nutrition.service.impl.AnalyseRepasServiceImpl.Reponse;
import com.kronos.chiron.utilisateur.model.Utilisateur;
import com.kronos.chiron.utilisateur.persistence.UtilisateurRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;

import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

import static com.kronos.chiron.core.exceptions.ErrorFactory.serviceUnavailable;
import static com.kronos.chiron.nutrition.service.CiqualDeLaMigration.nomme;
import static com.kronos.chiron.nutrition.service.CiqualDeLaMigration.numeroDe;
import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyDouble;
import static org.mockito.ArgumentMatchers.anyInt;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.atLeastOnce;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;

class AnalyseRepasServiceTest {

    private static final String RIZ = "Riz blanc, cru";
    private static final String POULET = "Poulet, filet sans peau cru";
    private static final String HUILE = "Huile d'olive vierge extra";
    private static final String PHOTO = "data:image/png;base64,AA";
    private static final LocalDate JEUDI = LocalDate.of(2026, 12, 24);

    private final ModeleStructure modele = mock(ModeleStructure.class);
    private final MesureIa mesure = mock(MesureIa.class);
    private final AlimentRepository table = mock(AlimentRepository.class);
    private final ConsommationRepository consommations = mock(ConsommationRepository.class);
    private final RechercheAliments recherche = mock(RechercheAliments.class);
    private final AlimentService aliments = mock(AlimentService.class);
    private final UtilisateurRepository utilisateurs = mock(UtilisateurRepository.class);
    private final TableCiqual ciqual = new TableCiqual(table);
    private final HabitudesAlimentaires habitudes = new HabitudesAlimentaires(consommations);
    private final AnalyseRepasServiceImpl service = new AnalyseRepasServiceImpl(modele, mesure, ciqual,
            new LectureRepas(habitudes, ciqual), habitudes, recherche, aliments, utilisateurs);

    @BeforeEach
    void setUp() {
        when(utilisateurs.findByUsername("athlete"))
                .thenReturn(Optional.of(Utilisateur.builder().id(7L).username("athlete").build()));
        when(table.findBySourceAndArchiveFalseOrderById(SourceAliment.CIQUAL))
                .thenReturn(CiqualDeLaMigration.aliments());
        when(consommations.dernieres(any(), any())).thenReturn(List.of());
        when(recherche.chercher(any(), any(), any(), anyInt())).thenReturn(List.of());
        when(aliments.produitDeMarque(any(), anyDouble())).thenReturn(Optional.empty());
    }

    @Test
    void observer_clearText_costsNoModelCall() {
        assertThat(observer("200 g de riz cuit, 2 œufs").lignes()).extracting(LigneAnalyseeDto::quantiteG)
                .containsExactly(80.0, 100.0);

        verifyNoInteractions(modele);
        verify(mesure, never()).verifierQuota(any());
    }

    @Test
    void observer_cookedPortion_isConvertedHereAndKeepsTheServedWeight() {
        repond(brut(RIZ, "cuit", 250), brut(POULET, "cuit", 150));

        assertThat(observer("riz poulet curry").lignes()).satisfiesExactly(riz -> {
            assertThat(riz.aliment().nom()).isEqualTo(RIZ);
            assertThat(riz.quantiteG()).isEqualTo(100);
            assertThat(riz.cuitG()).isEqualTo(250);
        }, poulet -> assertThat(poulet.quantiteG()).isEqualTo(200));
    }

    @Test
    void observer_rawWeight_isLeftAsGiven() {
        repond(brut(RIZ, "cru", 80));

        assertThat(observer("riz curry").lignes()).singleElement().satisfies(l -> {
            assertThat(l.quantiteG()).isEqualTo(80);
            assertThat(l.cuitG()).isNull();
        });
    }

    @Test
    void observer_photoWithoutAnyFigure_givesARangeWideEnoughToBeHonest() {
        repond(brut(RIZ, "cuit", 200).avec(195, 205));

        assertThat(service.observer("athlete", photo("avec de l'huile")).lignes()).singleElement().satisfies(l -> {
            assertThat(l.quantiteEstimee()).isTrue();
            assertThat(l.fourchette()).isEqualTo(new FourchetteDto(60, 100));
        });
    }

    @Test
    void observer_wideRangeFromTheModel_isKept() {
        repond(brut(RIZ, "cru", 100).avec(50, 180));

        assertThat(service.observer("athlete", photo(null)).lignes())
                .singleElement().satisfies(l -> assertThat(l.fourchette()).isEqualTo(new FourchetteDto(50, 180)));
    }

    @Test
    void observer_weightGivenInWords_hasNoRange() {
        repond(brut(RIZ, "cru", 80));

        assertThat(observer("80 g de riz au curry").lignes()).singleElement().satisfies(l -> {
            assertThat(l.quantiteEstimee()).isFalse();
            assertThat(l.fourchette()).isNull();
        });
    }

    @Test
    void observer_numberOutsideTheTable_isAnEstimateNotAWrongFood() {
        repond(Lu.estime("feta", "brut", 60, 5000, 14, 4, 21).numero(9999));

        assertThat(observer("de la feta").lignes()).singleElement().satisfies(l -> {
            assertThat(l.aliment()).isNull();
            assertThat(l.estimation().kcal()).isEqualTo(900);
        });
    }

    @Test
    void observer_energyBelowItsOwnMacros_isRaisedToMatchThem() {
        repond(Lu.estime("Burger", "restaurant", 200, 120, 13, 20, 14));

        assertThat(observer("un burger maison Joe").lignes())
                .singleElement().satisfies(l -> assertThat(l.estimation().kcal()).isEqualTo(13 * 4 + 20 * 4 + 14 * 9));
    }

    @Test
    void observer_packagedProductAlreadyScanned_isRecognised() {
        when(recherche.chercher(eq("Snickers"), eq(7L), any(), anyInt())).thenReturn(List.of(snickers(90)));
        repond(Lu.estime("Snickers", "emballe", 50, 480, 8, 60, 24));

        assertThat(observer("un snickers").lignes()).singleElement().satisfies(l -> {
            assertThat(l.aliment().id()).isEqualTo(90L);
            assertThat(l.aScanner()).isFalse();
        });
        verify(aliments, never()).produitDeMarque(any(), anyDouble());
    }

    @Test
    void observer_packagedProductKnownToOpenFoodFacts_needsNoScan() {
        when(aliments.produitDeMarque("Snickers", 480)).thenReturn(Optional.of(snickers(91)));
        repond(Lu.estime("Snickers", "emballe", 50, 480, 8, 60, 24));

        assertThat(observer("un snickers").lignes()).singleElement().satisfies(l -> {
            assertThat(l.aliment().id()).isEqualTo(91L);
            assertThat(l.aScanner()).isFalse();
        });
    }

    @Test
    void observer_openFoodFactsDown_fallsBackToTheEstimateAndAsksForAScan() {
        when(aliments.produitDeMarque(any(), anyDouble())).thenThrow(serviceUnavailable("panne"));
        repond(Lu.estime("Lasagnes", "emballe", 300, 150, 8, 14, 7));

        assertThat(observer("des lasagnes").lignes()).singleElement().satisfies(l -> {
            assertThat(l.aScanner()).isTrue();
            assertThat(l.estimation().kcal()).isEqualTo(150);
        });
    }

    @Test
    void observer_nutritionLabelRead_isExactAndNeedsNoScan() {
        repond(Lu.estime("Skyr vanille", "emballe", 150, 60, 10, 4, 0).lu());

        assertThat(service.observer("athlete", photo("j'en ai mangé 150 g")).lignes()).singleElement().satisfies(l -> {
            assertThat(l.valeursLues()).isTrue();
            assertThat(l.aScanner()).isFalse();
            assertThat(l.quantiteEstimee()).isFalse();
        });
        verify(aliments, never()).produitDeMarque(any(), anyDouble());
    }

    @Test
    void observer_restaurantDish_isEstimatedWithoutAskingForAScan() {
        repond(Lu.estime("Burger Mexico XL", "restaurant", 350, 260, 13, 20, 14));

        assertThat(observer("un burger mexico").lignes()).singleElement().satisfies(l -> {
            assertThat(l.aScanner()).isFalse();
            assertThat(l.quantiteEstimee()).isTrue();
        });
    }

    @Test
    void observer_firstAnswerLeftAtZero_asksAgain() {
        Lu vide = Lu.estime("Menu XL", "emballe", 0, 0, 0, 0, 0);
        Lu estimee = Lu.estime("Menu XL", "restaurant", 400, 250, 12, 22, 13);
        when(modele.demander(any(), eq(Reponse.class))).thenReturn(reponse(null, vide), reponse(null, estimee));

        assertThat(observer("un menu").lignes()).singleElement()
                .satisfies(l -> assertThat(l.quantiteG()).isEqualTo(400));
    }

    @Test
    void observer_stillAtZeroAfterAskingAgain_failsInsteadOfShowingZero() {
        repond(Lu.estime("Menu XL", "restaurant", 400, 0, 0, 0, 0));

        assertThatThrownBy(() -> observer("un menu")).hasMessageContaining("estimé");
    }

    @Test
    void observer_valuesOfTheWholePlate_asksAgainForAHundredGrams() {
        Lu assiette = Lu.estime("Pâtes à la carbonara", "restaurant", 350, 650, 22, 65, 32);
        Lu pour100g = Lu.estime("Pâtes à la carbonara", "restaurant", 350, 190, 7, 20, 9);
        when(modele.demander(any(), eq(Reponse.class))).thenReturn(reponse(null, assiette), reponse(null, pour100g));

        assertThat(service.observer("athlete", photo(null)).lignes()).singleElement()
                .satisfies(l -> assertThat(l.estimation().kcal()).isEqualTo(190));
    }

    @Test
    void observer_stillImpossibleAfterAskingAgain_failsInsteadOfShowingIt() {
        repond(Lu.estime("Pâtes à la carbonara", "restaurant", 350, 650, 22, 65, 32));

        assertThatThrownBy(() -> observer("des pâtes carbo")).hasMessageContaining("estimé");
    }

    @Test
    void observer_knownFoodSavedWithImpossibleValues_isNotReused() {
        when(recherche.chercher(eq("Carbonara"), eq(7L), any(), anyInt()))
                .thenReturn(List.of(Aliment.builder().id(725L).nom("Carbonara").source(SourceAliment.ESTIMATION)
                        .kcal(650).proteines(22).glucides(65).lipides(32).build()));
        repond(Lu.estime("Carbonara", "restaurant", 350, 190, 7, 20, 9));

        assertThat(observer("une carbonara").lignes()).singleElement()
                .satisfies(l -> assertThat(l.aliment()).isNull());
    }

    @Test
    void observer_drinkWithoutCalories_isAcceptedAtZero() {
        repond(Lu.estime("Coca Zéro", "restaurant", 330, 0, 0, 0, 0).sansCalories());

        assertThat(observer("un coca zéro").lignes())
                .singleElement().satisfies(l -> assertThat(l.estimation().kcal()).isZero());
    }

    @Test
    void observer_knownFoodSavedAtZero_isNotReused() {
        when(recherche.chercher(eq("Menu XL"), eq(7L), any(), anyInt())).thenReturn(
                List.of(Aliment.builder().id(90L).nom("Menu XL").source(SourceAliment.ESTIMATION).build()));
        repond(Lu.estime("Menu XL", "restaurant", 400, 250, 12, 22, 13));

        assertThat(observer("un menu").lignes()).singleElement().satisfies(l -> assertThat(l.aliment()).isNull());
    }

    @Test
    void observer_correction_keepsUntouchedLinesAndTheirUnits() {
        ConsommationDto oeufs = note(1, nomme("Oeuf cru"), 150, UniteMenagere.PIECE, 3);
        ConsommationDto riz = note(2, nomme(RIZ), 80, UniteMenagere.G, 80);
        repond(brut("Oeuf cru", "cru", 100).ligne(1), brut(RIZ, "cru", 80).ligne(2));

        List<LigneAnalyseeDto> lignes = service.observer("athlete", new RepasDecrit("c'était 2 œufs, sans sauce",
                List.of(), List.of(oeufs, riz), JEUDI, MomentRepas.DINER, "fr")).lignes();

        assertThat(lignes).satisfiesExactly(l -> assertThat(l.quantiteG()).isEqualTo(100), l -> {
            assertThat(l.quantiteG()).isEqualTo(80);
            assertThat(l.quantite()).isEqualTo(80);
            assertThat(l.quantiteEstimee()).isFalse();
        });
        assertThat(enonce()).contains("REPAS NOTÉ\n1. Oeuf cru : 150 g\n2. Riz blanc, cru : 80 g")
                .contains("CORRECTION\nc'était 2 œufs, sans sauce");
    }

    @Test
    void observer_correctionOfAnEstimatedDish_keepsTheSameFood() {
        Aliment burger = Aliment.builder().id(300L).nom("Burger, Joe").source(SourceAliment.ESTIMATION).kcal(260)
                .build();
        repond(Lu.estime("Burger", "restaurant", 200, 0, 0, 0, 0).ligne(1));

        assertThat(service.observer("athlete", new RepasDecrit("plutôt 200 g", List.of(),
                List.of(note(1, burger, 350, UniteMenagere.G, 350)), JEUDI, MomentRepas.DINER, "fr")).lignes())
                .singleElement().satisfies(l -> assertThat(l.aliment().id()).isEqualTo(300L));
    }

    @Test
    void observer_question_givesReadyToApplyAnswers() {
        when(modele.demander(any(), eq(Reponse.class))).thenReturn(reponse(new Question("Avec de l'huile ?", List.of(
                new Choix("Sans", 0, 0, 0),
                new Choix("1 cuillère", 0, numeroDe(HUILE), 13),
                new Choix("Plutôt 300 g de riz", 1, 0, 300),
                new Choix("Je ne sais pas", 0, 0, 0))), brut(RIZ, "cuit", 200)));

        assertThat(observer("riz au curry").question().reponses()).satisfiesExactly(
                sans -> assertThat(sans.effet()).isEqualTo(EffetReponse.AUCUN),
                huile -> {
                    assertThat(huile.effet()).isEqualTo(EffetReponse.AJOUTER);
                    assertThat(huile.aliment().nom()).isEqualTo(HUILE);
                    assertThat(huile.quantiteG()).isEqualTo(13);
                },
                riz -> assertThat(riz).isEqualTo(ReponseRepasDto.peser("Plutôt 300 g de riz", 0, 120, 300.0)),
                autre -> assertThat(autre.effet()).isEqualTo(EffetReponse.DIRE));
    }

    @Test
    void observer_questionWithoutChoices_isDropped() {
        when(modele.demander(any(), eq(Reponse.class)))
                .thenReturn(reponse(new Question("Avec de l'huile ?", List.of()), brut(RIZ, "cuit", 200)));

        assertThat(observer("riz au curry").question()).isNull();
    }

    @Test
    void observer_habits_goWithTheMealNotInTheCachedInstructions() {
        when(consommations.dernieres(any(), any())).thenReturn(List.of(
                Consommation.builder().aliment(nomme(RIZ)).quantiteG(90).jour(JEUDI).moment(MomentRepas.DINER)
                        .build()));
        repond(brut(RIZ, "cru", 90));

        observer("riz au curry");

        assertThat(enonce()).contains("Riz blanc, cru : 90 g");
        assertThat(demande().consigne()).doesNotContain("90 g").contains(numeroDe(RIZ) + " " + RIZ);
    }

    @Test
    void analyser_severalPhotos_areAllSent() {
        repond(brut(RIZ, "cuit", 200));

        service.analyser("athlete", new AnalyseRepasRequest(null, null, List.of(PHOTO, PHOTO), "fr"));

        assertThat(demande().photos()).hasSize(2);
    }

    @Test
    void analyser_olderAppSendingOnePhoto_stillWorks() {
        repond(brut(RIZ, "cuit", 200));

        assertThat(service.analyser("athlete", new AnalyseRepasRequest(null, PHOTO, null, null))).hasSize(1);
        assertThat(demande().photos()).containsExactly(PHOTO);
    }

    @Test
    void analyser_nothingGiven_isRefused() {
        assertThatThrownBy(() -> service.analyser("athlete", new AnalyseRepasRequest(" ", null, null, null)))
                .hasMessageContaining("photo");
    }

    private RepasAnalyseDto observer(String texte) {
        return service.observer("athlete",
                new RepasDecrit(texte, List.of(), List.of(), JEUDI, MomentRepas.DINER, "fr"));
    }

    private static RepasDecrit photo(String texte) {
        return new RepasDecrit(texte, List.of(PHOTO), List.of(), JEUDI, MomentRepas.DINER, "fr");
    }

    private void repond(Lu... lues) {
        when(modele.demander(any(), eq(Reponse.class))).thenReturn(reponse(null, lues));
    }

    private static Reponse reponse(Question question, Lu... lues) {
        return new Reponse(List.of(lues).stream().map(Lu::observation).toList(), question);
    }

    private DemandeStructuree demande() {
        ArgumentCaptor<DemandeStructuree> demande = ArgumentCaptor.forClass(DemandeStructuree.class);
        verify(modele, atLeastOnce()).demander(demande.capture(), eq(Reponse.class));
        return demande.getValue();
    }

    private String enonce() {
        return demande().texte();
    }

    private static Lu brut(String nom, String etat, double grammes) {
        return new Lu(new Observation(0, nom, "brut", numeroDe(nom), false, etat, grammes, grammes, grammes, false,
                false, 0, 0, 0, 0, 0));
    }

    private static Aliment snickers(long id) {
        return Aliment.builder().id(id).nom("Snickers").kcal(480).source(SourceAliment.OPEN_FOOD_FACTS).build();
    }

    private static ConsommationDto note(long id, Aliment aliment, double grammes, UniteMenagere unite,
            double quantite) {
        return new ConsommationDto(id, MomentRepas.DINER, AlimentDto.de(aliment), grammes, unite, quantite,
                MacrosDto.de(aliment, grammes), null, null, null, false);
    }

    private record Lu(Observation observation) {

        static Lu estime(String nom, String type, double grammes, double kcal, double proteines, double glucides,
                double lipides) {
            return new Lu(new Observation(0, nom, type, 0, false, "cuit", grammes, grammes, grammes, false, false, kcal,
                    proteines, glucides, lipides, 0));
        }

        Lu avec(double min, double max) {
            return copie(observation.ligne(), observation.numero(), min, max, observation.lu(),
                    observation.sansCalories());
        }

        Lu numero(int numero) {
            return copie(observation.ligne(), numero, observation.min(), observation.max(), observation.lu(),
                    observation.sansCalories());
        }

        Lu ligne(int ligne) {
            return copie(ligne, observation.numero(), observation.min(), observation.max(), observation.lu(),
                    observation.sansCalories());
        }

        Lu lu() {
            return copie(observation.ligne(), observation.numero(), observation.min(), observation.max(), true,
                    observation.sansCalories());
        }

        Lu sansCalories() {
            return copie(observation.ligne(), observation.numero(), observation.min(), observation.max(),
                    observation.lu(), true);
        }

        private Lu copie(int ligne, int numero, double min, double max, boolean lu, boolean sansCalories) {
            return new Lu(new Observation(ligne, observation.nom(), observation.type(), numero, observation.estime(),
                    observation.etat(), observation.grammes(), min, max, lu, sansCalories, observation.kcal(),
                    observation.proteines(), observation.glucides(), observation.lipides(), observation.fibres()));
        }
    }
}
