package com.kronos.chiron.push.persistence;

import com.kronos.chiron.push.model.PushSubscription;
import com.kronos.chiron.utilisateur.model.Role;
import com.kronos.chiron.utilisateur.model.Utilisateur;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface PushSubscriptionRepository extends JpaRepository<PushSubscription, Long> {

    List<PushSubscription> findByUtilisateurAndBilanHebdoTrue(Utilisateur utilisateur);

    @EntityGraph(attributePaths = "utilisateur")
    List<PushSubscription> findByBilanHebdoTrue();

    List<PushSubscription> findByBilanHebdoTrueAndUtilisateurRole(Role role);

    Optional<PushSubscription> findByEndpoint(String endpoint);

    void deleteByUtilisateurAndEndpoint(Utilisateur utilisateur, String endpoint);
}
