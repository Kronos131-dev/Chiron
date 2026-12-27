package com.kronos.chiron.utilisateur.service;

import com.kronos.chiron.utilisateur.model.Utilisateur;
import com.kronos.chiron.utilisateur.persistence.UtilisateurRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.junit.jupiter.api.io.TempDir;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.test.util.ReflectionTestUtils;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class PhotosAnonymesTest {

    private static final String PHOTO = "zoe@test.fr_0f8fad5b-d9cb-469f-a165-70867728950e_moi.png";

    @TempDir
    private Path dossier;
    @Mock
    private UtilisateurRepository utilisateurs;

    private PhotosAnonymes photos;

    @BeforeEach
    void setUp() {
        photos = new PhotosAnonymes(utilisateurs);
        ReflectionTestUtils.setField(photos, "uploadsDir", dossier.toString());
    }

    @Test
    void retirerLesEmails_photoAuNomDUnEmail_estRenommeeEtGardee() throws IOException {
        // Given
        Files.writeString(dossier.resolve(PHOTO), "image");
        Utilisateur zoe = Utilisateur.builder().icon(PHOTO).build();
        when(utilisateurs.findByIconContaining("@")).thenReturn(List.of(zoe));

        // When
        photos.retirerLesEmails();

        // Then
        assertThat(zoe.getIcon()).doesNotContain("@").endsWith(".png");
        assertThat(dossier.resolve(zoe.getIcon())).hasContent("image");
        assertThat(dossier.resolve(PHOTO)).doesNotExist();
        verify(utilisateurs).save(zoe);
    }

    @Test
    void retirerLesEmails_fichierDisparu_remetLImageParDefaut() {
        Utilisateur zoe = Utilisateur.builder().icon(PHOTO).build();
        when(utilisateurs.findByIconContaining("@")).thenReturn(List.of(zoe));

        photos.retirerLesEmails();

        assertThat(zoe.getIcon()).isEqualTo("default_icon.png");
    }

    @Test
    void nouveauNom_nomOriginalPiege_neGardeQueLExtension() {
        assertThat(PhotosAnonymes.nouveauNom("../../zoe@test.fr.JPG")).matches("athlete_[0-9a-f-]{36}_photo\\.JPG");
        assertThat(PhotosAnonymes.nouveauNom(null)).matches("athlete_[0-9a-f-]{36}_photo");
    }
}
