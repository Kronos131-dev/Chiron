package com.kronos.chiron.nutrition.service.impl;

import com.kronos.chiron.nutrition.client.OpenFoodFactsClient;
import com.kronos.chiron.nutrition.dto.NouvelAlimentRequest;
import com.kronos.chiron.nutrition.model.Aliment;
import com.kronos.chiron.nutrition.model.Consommation;
import com.kronos.chiron.nutrition.model.MomentRepas;
import com.kronos.chiron.nutrition.model.SourceAliment;
import com.kronos.chiron.nutrition.persistence.AlimentRepository;
import com.kronos.chiron.nutrition.persistence.ConsommationRepository;
import com.kronos.chiron.nutrition.service.RechercheAliments;
import com.kronos.chiron.utilisateur.model.Utilisateur;
import com.kronos.chiron.utilisateur.persistence.UtilisateurRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.util.List;
import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.lenient;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class AlimentServiceTest {

    @Mock
    private AlimentRepository repository;
    @Mock
    private ConsommationRepository consommations;
    @Mock
    private UtilisateurRepository utilisateurs;
    @Mock
    private RechercheAliments recherche;
    @Mock
    private OpenFoodFactsClient openFoodFacts;
    @InjectMocks
    private AlimentServiceImpl service;

    @BeforeEach
    void setUp() {
        lenient().when(utilisateurs.findByUsername("danae"))
                .thenReturn(Optional.of(Utilisateur.builder().id(7L).username("danae").build()));
    }

    @Test
    void creer_sameEstimateTwice_reusesTheFirstFood() {
        when(repository.findByProprietaireIdAndSourceAndNomIgnoreCaseAndArchiveFalse(7L, SourceAliment.ESTIMATION,
                "Snickers")).thenReturn(List.of(snickers(12L, 490)));

        assertThat(service.creer("danae", estimation(490)).id()).isEqualTo(12L);

        verify(repository, never()).save(any());
    }

    @Test
    void creer_sameNameWithOtherValues_keepsBothFoods() {
        when(repository.findByProprietaireIdAndSourceAndNomIgnoreCaseAndArchiveFalse(7L, SourceAliment.ESTIMATION,
                "Snickers")).thenReturn(List.of(snickers(12L, 490)));
        when(repository.save(any())).thenReturn(snickers(13L, 470));

        assertThat(service.creer("danae", estimation(470)).id()).isEqualTo(13L);
    }

    @Test
    void recents_sameNameUnderSeveralFoods_listsItOnce() {
        when(consommations.dernieres(eq(7L), any()))
                .thenReturn(List.of(mange(snickers(12L, 490)), mange(snickers(13L, 470))));

        assertThat(service.recents("danae", MomentRepas.COLLATION)).singleElement()
                .satisfies(recent -> assertThat(recent.aliment().id()).isEqualTo(12L));
    }

    @Test
    void produitDeMarque_severalVariants_takesTheOneWithTheExpectedEnergy() {
        when(openFoodFacts.parNom("Snickers")).thenReturn(List.of(produit("Snickers glacé", 330),
                produit("Barre chocolatée, Snickers", 488), produit("Mars", 480)));
        when(repository.findBySourceAndCodeExterneAndProprietaireIsNull(any(), any())).thenReturn(Optional.empty());
        when(repository.save(any())).thenAnswer(i -> i.getArgument(0));

        assertThat(service.produitDeMarque("Snickers", 480)).get()
                .satisfies(trouve -> assertThat(trouve.getNom()).isEqualTo("Barre chocolatée, Snickers"));

        verify(repository).save(any());
    }

    @Test
    void produitDeMarque_nothingCloseEnough_savesNothing() {
        when(openFoodFacts.parNom("Snickers")).thenReturn(List.of(produit("Snickers glacé", 330)));

        assertThat(service.produitDeMarque("Snickers", 480)).isEmpty();

        verify(repository, never()).save(any());
    }

    private static Aliment produit(String nom, double kcal) {
        return Aliment.builder().nom(nom).codeExterne(nom).source(SourceAliment.OPEN_FOOD_FACTS).kcal(kcal).build();
    }

    private static NouvelAlimentRequest estimation(double kcal) {
        return new NouvelAlimentRequest("Snickers", kcal, 8.0, 60.0, 24.0, null, null, true);
    }

    private static Aliment snickers(Long id, double kcal) {
        return Aliment.builder().id(id).nom("Snickers").source(SourceAliment.ESTIMATION)
                .kcal(kcal).proteines(8).glucides(60).lipides(24).build();
    }

    private static Consommation mange(Aliment aliment) {
        return Consommation.builder().aliment(aliment).moment(MomentRepas.COLLATION).quantiteG(50).quantite(50)
                .build();
    }
}
