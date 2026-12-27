package com.kronos.chiron.utilisateur.service;

import com.kronos.chiron.utilisateur.model.Utilisateur;
import com.kronos.chiron.utilisateur.persistence.UtilisateurRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.context.event.ApplicationReadyEvent;
import org.springframework.context.event.EventListener;
import org.springframework.stereotype.Component;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.InvalidPathException;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.util.UUID;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

@Component
@RequiredArgsConstructor
@Slf4j
public class PhotosAnonymes {

    private static final Pattern EXTENSION = Pattern.compile("\\.[A-Za-z0-9]{1,5}$");
    private static final String IMAGE_PAR_DEFAUT = "default_icon.png";

    private final UtilisateurRepository utilisateurs;
    @Value("${chiron.uploads-dir:./uploads/images}")
    private String uploadsDir;

    public static String nouveauNom(String nomOriginal) {
        Matcher extension = EXTENSION.matcher(nomOriginal == null ? "" : nomOriginal);
        return "athlete_" + UUID.randomUUID() + "_photo" + (extension.find() ? extension.group() : "");
    }

    // WHY: le nom du fichier portait le pseudo, et l'adresse d'une photo est publique. Une migration SQL
    // ne peut pas renommer un fichier : celles des athlètes dont le pseudo était un email le sont ici.
    @EventListener(ApplicationReadyEvent.class)
    public void retirerLesEmails() {
        utilisateurs.findByIconContaining("@").forEach(this::renommer);
    }

    private void renommer(Utilisateur athlete) {
        athlete.setIcon(deplacer(athlete.getIcon()));
        utilisateurs.save(athlete);
        log.info("PHOTO_ANONYMISEE user={}", athlete.getId());
    }

    private String deplacer(String ancien) {
        try {
            Path dossier = Paths.get(uploadsDir).toAbsolutePath().normalize();
            Path photo = dossier.resolve(ancien).normalize();
            if (!dossier.equals(photo.getParent())) return IMAGE_PAR_DEFAUT;
            String nouveau = nouveauNom(ancien);
            Files.move(photo, dossier.resolve(nouveau));
            return nouveau;
        } catch (IOException | InvalidPathException e) {
            log.warn("PHOTO_NON_RENOMMEE : {}", e.getClass().getSimpleName());
            return IMAGE_PAR_DEFAUT;
        }
    }
}
