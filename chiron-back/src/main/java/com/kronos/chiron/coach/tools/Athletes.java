package com.kronos.chiron.coach.tools;

import com.kronos.chiron.utilisateur.model.Role;
import com.kronos.chiron.utilisateur.model.Utilisateur;
import com.kronos.chiron.utilisateur.persistence.UtilisateurRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Component;
import org.springframework.web.ErrorResponseException;

import static com.kronos.chiron.core.exceptions.ErrorFactory.forbidden;
import static com.kronos.chiron.core.exceptions.ErrorFactory.notFound;
import static java.util.stream.Collectors.joining;

@Component
@RequiredArgsConstructor
class Athletes {

    private static final int PROPOSITIONS = 10;

    private final UtilisateurRepository utilisateurs;

    Utilisateur de(Tour tour) {
        return utilisateurs.findById(tour.utilisateurId()).orElseThrow(() -> notFound("Utilisateur introuvable"));
    }

    Utilisateur consultable(Tour tour, String nom) {
        Utilisateur demandeur = de(tour);
        if (Ecrits.estVide(nom) || nom.strip().equalsIgnoreCase(demandeur.getUsername())) return demandeur;
        boolean admin = demandeur.getRole() == Role.ADMIN;
        Utilisateur vise = utilisateurs.findByUsernameIgnoreCase(nom.strip())
                .orElseThrow(() -> inconnu(nom.strip(), admin));
        if (!admin && !Boolean.TRUE.equals(vise.getIsPublic())) {
            throw forbidden("Le profil de « " + vise.getUsername() + " » est privé.");
        }
        return vise;
    }

    private ErrorResponseException inconnu(String nom, boolean admin) {
        String proches = admin
                ? utilisateurs.findByUsernameContainingIgnoreCase(nom).stream().limit(PROPOSITIONS)
                        .map(Utilisateur::getUsername).collect(joining(", "))
                : "";
        return notFound("Aucun athlète « " + nom + " »." + (proches.isEmpty() ? "" : " Noms proches : " + proches));
    }
}
