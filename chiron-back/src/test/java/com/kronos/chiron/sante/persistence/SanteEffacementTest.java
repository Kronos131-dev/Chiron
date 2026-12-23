package com.kronos.chiron.sante.persistence;

import com.kronos.chiron.sante.model.SanteActivite;
import com.kronos.chiron.sante.model.SanteFrequenceCardiaque;
import com.kronos.chiron.sante.model.SanteJour;
import com.kronos.chiron.sante.model.SourceActivite;
import com.kronos.chiron.sante.model.StatutEnrichissement;
import com.kronos.chiron.sante.model.TypeActivite;
import com.kronos.chiron.sante.service.CaloriesSeanceService;
import com.kronos.chiron.sante.service.SanteEffacementService;
import com.kronos.chiron.sante.service.impl.SanteEffacementServiceImpl;
import com.kronos.chiron.utilisateur.model.Role;
import com.kronos.chiron.utilisateur.model.Utilisateur;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.data.jpa.test.autoconfigure.DataJpaTest;
import org.springframework.boot.jpa.test.autoconfigure.TestEntityManager;
import org.springframework.context.annotation.Import;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.context.bean.override.mockito.MockitoBean;

import java.time.LocalDate;
import java.time.LocalDateTime;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.when;

@DataJpaTest
@ActiveProfiles("test")
@Import(SanteEffacementServiceImpl.class)
class SanteEffacementTest {

    private static final LocalDateTime DEBUT = LocalDateTime.of(2026, 12, 1, 18, 0);

    @Autowired
    private TestEntityManager em;
    @Autowired
    private SanteEffacementService effacement;
    @Autowired
    private SanteActiviteRepository activites;
    @Autowired
    private SanteJourRepository jours;
    @Autowired
    private SanteFrequenceCardiaqueRepository frequences;
    @MockitoBean
    private CaloriesSeanceService caloriesSeanceService;

    @Test
    void effacer_unAthlete_retireSesMesuresSansToucherCellesDesAutres() {
        // Given
        Utilisateur alice = athlete("alice");
        Utilisateur bob = athlete("bob");
        mesures(alice);
        mesures(bob);
        when(caloriesSeanceService.estimer(any())).thenReturn(310);

        // When
        effacement.effacer(alice);
        em.flush();
        em.clear();

        // Then
        assertThat(jours.findAll()).extracting(j -> j.getUtilisateur().getId()).containsExactly(bob.getId());
        assertThat(frequences.findAll()).extracting(f -> f.getUtilisateur().getId()).containsExactly(bob.getId());
        assertThat(activites.findByUtilisateurAndSource(bob, SourceActivite.GOOGLE_DETECTE)).hasSize(1);
        assertThat(activites.findByUtilisateurAndSource(alice, SourceActivite.GOOGLE_DETECTE)).isEmpty();
        assertThat(activites.findByUtilisateurAndSource(alice, SourceActivite.CHIRON_MUSCU)).singleElement()
                .satisfies(seance -> {
                    assertThat(seance.getFcMoyenne()).isNull();
                    assertThat(seance.getCalories()).isEqualTo(310);
                    assertThat(seance.isCaloriesEstimees()).isTrue();
                });
    }

    private Utilisateur athlete(String nom) {
        return em.persist(Utilisateur.builder().username(nom).password("x").role(Role.USER).isPublic(false).build());
    }

    private void mesures(Utilisateur athlete) {
        for (SourceActivite source : SourceActivite.values()) {
            em.persist(SanteActivite.builder().utilisateur(athlete).source(source)
                    .typeActivite(TypeActivite.MUSCULATION).startTime(DEBUT).endTime(DEBUT.plusHours(1))
                    .fcMoyenne(132.0).calories(480).statutEnrichissement(StatutEnrichissement.COMPLET).build());
        }
        em.persist(SanteJour.builder().utilisateur(athlete).date(LocalDate.of(2026, 12, 1)).pas(9000)
                .syncedAt(DEBUT).build());
        em.persist(SanteFrequenceCardiaque.builder().utilisateur(athlete).horodatage(DEBUT).fcMoyenne(130.0)
                .syncedAt(DEBUT).build());
    }
}
