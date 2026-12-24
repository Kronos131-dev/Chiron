package com.kronos.chiron.nutrition.service;

import com.kronos.chiron.nutrition.dto.LigneAnalyseeDto;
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
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;
import org.junit.jupiter.params.provider.ValueSource;

import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;

class LectureRepasTest {

    private static final long ATHLETE = 7;
    private static final LocalDate JEUDI = LocalDate.of(2026, 12, 24);

    private final AlimentRepository aliments = mock(AlimentRepository.class);
    private final ConsommationRepository consommations = mock(ConsommationRepository.class);
    private final LectureRepas lecture = new LectureRepas(new HabitudesAlimentaires(consommations),
            new TableCiqual(aliments));

    @BeforeEach
    void setUp() {
        when(aliments.findBySourceAndArchiveFalseOrderById(SourceAliment.CIQUAL))
                .thenReturn(CiqualDeLaMigration.aliments());
        aMange();
    }

    @Test
    void nomsDansLaTable_everyUsualFood_existsInCiqual() {
        assertThat(CiqualDeLaMigration.aliments()).extracting(Aliment::getNom)
                .containsAll(AlimentsCourants.nomsDansLaTable());
    }

    @ParameterizedTest
    @CsvSource(delimiter = '|', value = {
            "80 g de riz | Riz blanc, cru | 80",
            "80g de riz sec | Riz blanc, cru | 80",
            "200 g de riz cuit | Riz blanc, cru | 80",
            "250 grammes de pâtes cuites | Pâtes sèches, standard, crues | 100",
            "150 g de blanc de poulet grillé | Poulet, filet sans peau cru | 200",
            "150 g de poulet cru | Poulet, filet sans peau cru | 150",
            "Riz basmati : 90 g | Riz thaï ou basmati, cru | 90",
            "2 œufs | Oeuf cru | 100",
            "deux oeufs durs | Oeuf cru | 100",
            "une banane | Banane, chair sans peau, crue | 120",
            "un demi avocat | Avocat, chair sans peau, sans noyau, cru | 75",
            "1 cuillère à soupe d'huile d'olive | Huile d'olive vierge extra | 13.5",
            "1 càs d'huile | Huile végétale (aliment moyen) | 13.5",
            "2 c. à café de miel | Miel | 14",
            "20 cl de lait | Lait demi-écrémé, UHT | 200",
            "0,2 kg de brocolis | Brocoli, cru | 200",
            "125 g de cabillaud | Cabillaud, cru | 125",
            "30 g de raisins secs | Raisin sec | 30",
            "steak haché 5% 125 g | Boeuf, steak haché 5% MG cru | 125",
            "Ce midi j'ai mangé 120 g de saumon | Saumon, élevage, cru | 120",
            "120 g of chicken breast | Poulet, filet sans peau cru | 120"})
    void lire_oneClearFood_isWeighedWithoutAModel(String texte, String nom, double grammes) {
        assertThat(lire(texte).orElseThrow().lignes()).singleElement().satisfies(l -> {
            assertThat(l.aliment().nom()).isEqualTo(nom);
            assertThat(l.quantiteG()).isEqualTo(grammes);
            assertThat(l.quantiteEstimee()).isFalse();
        });
    }

    @Test
    void lire_severalFoods_keepsTheirOrderAndUnits() {
        List<LigneAnalyseeDto> lignes = lire("200 g de riz cuit, 2 œufs et une cuillère à soupe d'huile d'olive.")
                .orElseThrow().lignes();

        assertThat(lignes).extracting(LigneAnalyseeDto::quantiteG).containsExactly(80.0, 100.0, 13.5);
        assertThat(lignes).extracting(LigneAnalyseeDto::unite)
                .containsExactly(UniteMenagere.G, UniteMenagere.PIECE, UniteMenagere.CAS);
        assertThat(lignes.getFirst().cuitG()).isEqualTo(200);
    }

    @ParameterizedTest
    @ValueSource(strings = {"un burger", "200 g de riz au lait", "du riz", "un peu de riz", "200 g de poulet curry",
            "une assiette de pâtes", "150 g de thon", "une part de tarte aux pommes", "80 g de riz et une sauce maison",
            "un verre de lait", "50 g de pommes sèches", "2 steaks hachés 5%", "10 kg de riz", "avocat toast", "",
            "j'ai sauté le repas", "rien", "comme d'habitude"})
    void lire_anyDoubt_leavesTheWholeMealToTheAnalysis(String texte) {
        assertThat(lire(texte)).isEmpty();
    }

    @Test
    void lire_bigPortionWithoutState_asksRawOrCooked() {
        RepasAnalyseDto lu = lire("200 g de riz, 100 g de poulet").orElseThrow();

        assertThat(lu.question().texte()).isEqualTo("200 g de riz blanc : pesés crus ou cuits ?");
        assertThat(lu.question().reponses()).extracting(ReponseRepasDto::effet)
                .containsExactly(EffetReponse.AUCUN, EffetReponse.PESER);
        assertThat(lu.question().reponses().getLast()).satisfies(cuits -> {
            assertThat(cuits.ligne()).isZero();
            assertThat(cuits.quantiteG()).isEqualTo(80);
        });
    }

    @Test
    void lire_portionTheAthleteAlreadyWeighs_asksNothing() {
        aMange(repas("Riz blanc, cru", 180, MomentRepas.DINER, JEUDI.minusDays(3)));

        assertThat(lire("200 g de riz").orElseThrow().question()).isNull();
    }

    @Test
    void lire_foodWithoutQuantity_takesTheUsualPortionAndSaysSo() {
        aMange(repas("Riz blanc, cru", 90, MomentRepas.DINER, JEUDI.minusDays(3)));

        assertThat(lire("du riz").orElseThrow().lignes()).singleElement().satisfies(l -> {
            assertThat(l.quantiteG()).isEqualTo(90);
            assertThat(l.quantiteEstimee()).isTrue();
        });
    }

    @Test
    void lire_productOfTheAthlete_isPreferredWhenNamedInFull() {
        Aliment skyr = Aliment.builder().id(900L).nom("Skyr nature, Marque").source(SourceAliment.OPEN_FOOD_FACTS)
                .portionG(150.0).kcal(57).build();
        aMange(Consommation.builder().aliment(skyr).quantiteG(150).quantite(1).unite(UniteMenagere.PORTION)
                .moment(MomentRepas.COLLATION).jour(JEUDI.minusDays(1)).build());

        assertThat(lire("2 skyrs nature").orElseThrow().lignes()).singleElement().satisfies(l -> {
            assertThat(l.aliment().id()).isEqualTo(900L);
            assertThat(l.quantiteG()).isEqualTo(300);
            assertThat(l.unite()).isEqualTo(UniteMenagere.PORTION);
        });
        assertThat(lire("150 g de skyr")).isEmpty();
    }

    @Test
    void lire_usualMeal_takesTheLastOneOfThatMoment() {
        aMange(repas("Banane, chair sans peau, crue", 120, MomentRepas.PETIT_DEJEUNER, JEUDI.minusDays(2)),
                repas("Avoine, crue", 60, MomentRepas.PETIT_DEJEUNER, JEUDI.minusDays(2)),
                repas("Riz blanc, cru", 90, MomentRepas.DEJEUNER, JEUDI.minusDays(2)),
                repas("Oeuf cru", 100, MomentRepas.PETIT_DEJEUNER, JEUDI.minusDays(5)));

        assertThat(lire("mon petit-déj habituel", MomentRepas.PETIT_DEJEUNER).orElseThrow().lignes())
                .extracting(LigneAnalyseeDto::nom)
                .containsExactly("Avoine, crue", "Banane, chair sans peau, crue");
        assertThat(lire("comme hier", MomentRepas.PETIT_DEJEUNER)).isEmpty();
    }

    @Test
    void lire_englishAthlete_getsTheQuestionInEnglish() {
        RepasAnalyseDto lu = lecture.lire(
                new RepasDecrit("200 g rice", List.of(), List.of(), JEUDI, MomentRepas.DINER, "en"), ATHLETE)
                .orElseThrow();

        assertThat(lu.question().reponses()).extracting(ReponseRepasDto::libelle)
                .containsExactly("Before cooking", "Once cooked");
    }

    private Optional<RepasAnalyseDto> lire(String texte) {
        return lire(texte, MomentRepas.DINER);
    }

    private Optional<RepasAnalyseDto> lire(String texte, MomentRepas moment) {
        return lecture.lire(new RepasDecrit(texte, List.of(), List.of(), JEUDI, moment, "fr"), ATHLETE);
    }

    private void aMange(Consommation... prises) {
        when(consommations.dernieres(eq(ATHLETE), any())).thenReturn(List.of(prises));
    }

    private static Consommation repas(String nom, double grammes, MomentRepas moment, LocalDate jour) {
        return Consommation.builder().aliment(CiqualDeLaMigration.nomme(nom)).quantiteG(grammes).quantite(grammes)
                .moment(moment).jour(jour).build();
    }
}
