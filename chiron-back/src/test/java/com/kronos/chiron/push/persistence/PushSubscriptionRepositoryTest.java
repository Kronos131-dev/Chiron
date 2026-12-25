package com.kronos.chiron.push.persistence;

import com.kronos.chiron.push.model.PushSubscription;
import com.kronos.chiron.utilisateur.model.Role;
import com.kronos.chiron.utilisateur.model.Utilisateur;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.data.jpa.test.autoconfigure.DataJpaTest;
import org.springframework.boot.jpa.test.autoconfigure.TestEntityManager;
import org.springframework.test.context.ActiveProfiles;

import static org.assertj.core.api.Assertions.assertThat;

@DataJpaTest
@ActiveProfiles("test")
class PushSubscriptionRepositoryTest {

    @Autowired
    private TestEntityManager em;

    @Autowired
    private PushSubscriptionRepository abonnements;

    @Test
    void findByBilanHebdoTrueAndUtilisateurRole_keepsOnlyTheAdminsDevices() {
        // Given
        PushSubscription duGerant = appareil("gerant", Role.ADMIN, true);
        appareil("gerant-coupe", Role.ADMIN, false);
        appareil("athlete", Role.USER, true);
        em.flush();

        // When / Then
        assertThat(abonnements.findByBilanHebdoTrueAndUtilisateurRole(Role.ADMIN)).containsExactly(duGerant);
    }

    private PushSubscription appareil(String username, Role role, boolean actif) {
        Utilisateur utilisateur = em
                .persist(Utilisateur.builder().username(username).password("x").role(role).build());
        return em.persist(PushSubscription.builder().utilisateur(utilisateur).endpoint("https://push.test/" + username)
                .cleP256dh("p").cleAuth("a").bilanHebdo(actif).build());
    }
}
