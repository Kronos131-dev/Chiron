package com.kronos.chiron.sante.persistence;

import com.kronos.chiron.sante.model.SanteCarte;
import com.kronos.chiron.utilisateur.model.Role;
import com.kronos.chiron.utilisateur.model.Utilisateur;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.data.jpa.test.autoconfigure.DataJpaTest;
import org.springframework.boot.jpa.test.autoconfigure.TestEntityManager;
import org.springframework.test.context.ActiveProfiles;

import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;

@DataJpaTest
@ActiveProfiles("test")
class SanteCarteRepositoryTest {

    @Autowired
    private TestEntityManager em;
    @Autowired
    private SanteCarteRepository cartes;

    @Test
    void effacerTout_thenSaveSameKeys_keepsNewOrderAndOtherUsers() {
        // Given
        Utilisateur alice = athlete("alice");
        Utilisateur bob = athlete("bob");
        cartes.saveAll(List.of(carte(alice, "pas", 0), carte(alice, "vfc", 1), carte(bob, "pas", 0)));
        em.flush();

        // When
        cartes.effacerTout(alice);
        cartes.saveAll(List.of(carte(alice, "pas", 1), carte(alice, "vfc", 0)));
        em.flush();
        em.clear();

        // Then
        assertThat(cartes.findByUtilisateurOrderByRangAsc(alice)).extracting(SanteCarte::getCle)
                .containsExactly("vfc", "pas");
        assertThat(cartes.findByUtilisateurOrderByRangAsc(bob)).hasSize(1);
    }

    private Utilisateur athlete(String nom) {
        return em.persist(Utilisateur.builder().username(nom).password("x").role(Role.USER).isPublic(false).build());
    }

    private SanteCarte carte(Utilisateur athlete, String cle, int rang) {
        return SanteCarte.builder().utilisateur(athlete).cle(cle).rang(rang).visible(true).build();
    }
}
