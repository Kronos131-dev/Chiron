package com.kronos.chiron.exercice.service.impl;

import org.springframework.web.ErrorResponseException;

import org.springframework.http.HttpStatus;

import com.kronos.chiron.exercice.model.ExerciceDefinition;
import com.kronos.chiron.exercice.model.Famille;
import com.kronos.chiron.exercice.model.MuscleGroup;
import com.kronos.chiron.exercice.model.NiveauDifficulte;
import com.kronos.chiron.exercice.model.TypeEquipement;
import com.kronos.chiron.seance.model.WodType;

import com.kronos.chiron.exercice.dto.ExerciceCatalogueDto;
import com.kronos.chiron.exercice.dto.ExerciceDefinitionDto;
import com.kronos.chiron.exercice.persistence.ExerciceDefinitionRepository;
import com.kronos.chiron.exercice.service.RechercheExercices;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.Spy;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.core.io.Resource;

import java.time.Clock;
import java.time.Instant;
import java.time.ZoneId;
import java.util.List;
import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class ExerciceDefinitionServiceTest {

    @Mock
    private ExerciceDefinitionRepository repository;
    @Mock
    private RechercheExercices recherche;
    @Spy
    private Clock clock = Clock.system(ZoneId.of("Europe/Paris"));

    @InjectMocks
    private ExerciceDefinitionServiceImpl service;

    private ExerciceDefinition buildDef(Long id, String nomFr, String nomEn, MuscleGroup muscle) {
        return ExerciceDefinition.builder()
                .id(id)
                .nomFr(nomFr)
                .nomEn(nomEn)
                .musclePrincipal(muscle)
                .typeEquipement(TypeEquipement.BARRE)
                .difficulte(NiveauDifficulte.INTERMEDIAIRE)
                .musclesSecondaires(List.of())
                .gifPath("Barbell_Squat")
                .build();
    }

    // ── search ────────────────────────────────────────────────────────────────

    private void trouver(ExerciceDefinition... defs) {
        List<Long> ids = java.util.Arrays.stream(defs).map(ExerciceDefinition::getId).toList();
        when(recherche.chercher(any(), any(), any(), any())).thenReturn(ids);
        when(repository.findAllById(ids)).thenReturn(List.of(defs));
    }

    @Test
    void search_resultatsTrouves_gardeLOrdreDePertinence() {
        // Given
        ExerciceDefinition squat = buildDef(1L, "Squat à la barre", "Barbell Squat", MuscleGroup.QUADRICEPS);
        ExerciceDefinition presse = buildDef(2L, "Presse à cuisses", "Leg Press", MuscleGroup.QUADRICEPS);
        when(recherche.chercher("cuisses", null, null, null)).thenReturn(List.of(2L, 1L));
        when(repository.findAllById(List.of(2L, 1L))).thenReturn(List.of(squat, presse));

        // When
        List<ExerciceDefinitionDto> results = service.search("cuisses", null, null, null);

        // Then
        assertThat(results).extracting(ExerciceDefinitionDto::nomFr)
                .containsExactly("Presse à cuisses", "Squat à la barre");
    }

    @Test
    void search_invalidMuscleName_throwsIllegalArgument() {
        assertThatThrownBy(() -> service.search(null, "INVALID_MUSCLE", null, null))
                .isInstanceOf(IllegalArgumentException.class);
        verifyNoInteractions(repository, recherche);
    }

    @Test
    void search_filtresTextuels_transmetLesEnums() {
        service.search("squat", "QUADRICEPS", "BARRE", "INTERMEDIAIRE");

        verify(recherche).chercher("squat", MuscleGroup.QUADRICEPS, TypeEquipement.BARRE,
                NiveauDifficulte.INTERMEDIAIRE);
    }

    @Test
    void search_plusDeCinquanteResultats_nEnChargeQueCinquante() {
        // Given
        List<Long> ids = java.util.stream.LongStream.range(0, 60).boxed().toList();
        when(recherche.chercher(null, null, null, null)).thenReturn(ids);

        // When
        service.search(null, null, null, null);

        // Then
        verify(repository).findAllById(ids.subList(0, 50));
    }

    @Test
    void catalogue_exercicesPlusOuMoinsPratiques_metLesPlusPratiquesEnTete() {
        // Given
        ExerciceDefinition rare = buildDef(1L, "Abdos", "Abs", MuscleGroup.ABDOMINAUX);
        ExerciceDefinition courant = buildDef(2L, "Squat à la barre", "Barbell Squat", MuscleGroup.QUADRICEPS);
        courant.setUsageCount(12L);
        courant.setGifPath(null);
        when(repository.findAll()).thenReturn(List.of(rare, courant));

        // When
        List<ExerciceCatalogueDto> catalogue = service.catalogue();

        // Then
        assertThat(catalogue).extracting(ExerciceCatalogueDto::id).containsExactly(2L, 1L);
        assertThat(catalogue).extracting(ExerciceCatalogueDto::photo).containsExactly(false, true);
    }

    @Test
    void catalogue_optionDUneFiche_porteSaFamilleSaFicheEtSonLibelle() {
        // Given
        ExerciceDefinition option = buildDef(1222L, "Tirage horizontal prise large", "Wide-Grip Row", MuscleGroup.DOS);
        option.setFamille(Famille.ROWING);
        option.setVarianteDe(626L);
        option.setOptionFr("Prise large");
        option.setOptionEn("Wide grip");
        when(repository.findAll()).thenReturn(List.of(option));

        // When
        ExerciceCatalogueDto fiche = service.catalogue().getFirst();

        // Then
        assertThat(fiche.famille()).isEqualTo(Famille.ROWING);
        assertThat(fiche.varianteDe()).isEqualTo(626L);
        assertThat(fiche.optionFr()).isEqualTo("Prise large");
        assertThat(fiche.optionEn()).isEqualTo("Wide grip");
    }

    @Test
    void catalogue_reluDansLesDixMinutes_neRelitPasLaBase() {
        Instant depart = Instant.parse("2026-12-25T10:00:00Z");
        when(clock.instant()).thenReturn(depart, depart.plusSeconds(599), depart.plusSeconds(600));
        when(repository.findAll()).thenReturn(List.of(buildDef(1L, "Abdos", "Abs", MuscleGroup.ABDOMINAUX)));

        assertThat(service.catalogue()).isSameAs(service.catalogue());
        verify(repository).findAll();

        service.catalogue();
        verify(repository, times(2)).findAll();
    }

    // ── getById ───────────────────────────────────────────────────────────────

    @Test
    void getById_found_returnsDto() {
        ExerciceDefinition def = buildDef(42L, "Développé couché", "Bench Press", MuscleGroup.PECTORAUX);
        when(repository.findById(42L)).thenReturn(Optional.of(def));

        ExerciceDefinitionDto dto = service.getById(42L);

        assertThat(dto.id()).isEqualTo(42L);
        assertThat(dto.nomFr()).isEqualTo("Développé couché");
    }

    @Test
    void getById_notFound_throwsNoSuchElement() {
        when(repository.findById(999L)).thenReturn(Optional.empty());

        assertThatThrownBy(() -> service.getById(999L))
                .isInstanceOfSatisfying(ErrorResponseException.class,
                        e -> assertThat(e.getStatusCode()).isEqualTo(HttpStatus.NOT_FOUND));
    }

    // ── toDto / imageUrl building ─────────────────────────────────────────────

    @Test
    void toDto_withGifPath_buildsImageUrls() {
        ExerciceDefinition def = buildDef(5L, null, "Pull-Up", MuscleGroup.DOS);
        trouver(def);

        ExerciceDefinitionDto dto = service.search(null, null, null, null).get(0);

        assertThat(dto.imageUrl()).isEqualTo("/api/exercices/5/image/0");
        assertThat(dto.imageUrl2()).isEqualTo("/api/exercices/5/image/1");
    }

    @Test
    void toDto_withoutGifPath_imageUrlsAreNull() {
        ExerciceDefinition def = ExerciceDefinition.builder()
                .id(7L)
                .nomEn("Unknown")
                .gifPath(null)
                .musclesSecondaires(List.of())
                .build();
        trouver(def);

        ExerciceDefinitionDto dto = service.search(null, null, null, null).get(0);

        assertThat(dto.imageUrl()).isNull();
        assertThat(dto.imageUrl2()).isNull();
    }

    @Test
    void toDto_ficheComplete_porteLesQuatrePartiesDansLesDeuxLangues() {
        // Given
        ExerciceDefinition def = ExerciceDefinition.builder()
                .id(11L)
                .nomEn("Bench Press")
                .resumeFr("Pousser la barre allongé.")
                .resumeEn("Pressing the bar lying down.")
                .miseEnPlaceFr("Pieds à plat.")
                .miseEnPlaceEn("Feet flat.")
                .descriptionFr("Descends la barre.")
                .descriptionEn("Lower the bar.")
                .erreursFr("Décoller les fesses.")
                .erreursEn("Lifting your hips.")
                .build();
        trouver(def);

        // When
        ExerciceDefinitionDto dto = service.search(null, null, null, null).get(0);

        // Then
        assertThat(dto).extracting(ExerciceDefinitionDto::resumeFr, ExerciceDefinitionDto::miseEnPlaceFr,
                ExerciceDefinitionDto::descriptionFr, ExerciceDefinitionDto::erreursFr)
                .containsExactly("Pousser la barre allongé.", "Pieds à plat.", "Descends la barre.",
                        "Décoller les fesses.");
        assertThat(dto).extracting(ExerciceDefinitionDto::resumeEn, ExerciceDefinitionDto::miseEnPlaceEn,
                ExerciceDefinitionDto::descriptionEn, ExerciceDefinitionDto::erreursEn)
                .containsExactly("Pressing the bar lying down.", "Feet flat.", "Lower the bar.",
                        "Lifting your hips.");
    }

    @Test
    void toDto_wodDefinition_exposesWodType() {
        ExerciceDefinition def = ExerciceDefinition.builder()
                .id(9L)
                .nomFr("Cindy")
                .nomEn("Cindy")
                .musclePrincipal(MuscleGroup.CARDIO)
                .typeEquipement(TypeEquipement.WOD)
                .difficulte(NiveauDifficulte.AVANCE)
                .wodType(WodType.CINDY)
                .musclesSecondaires(List.of())
                .build();
        trouver(def);

        ExerciceDefinitionDto dto = service.search(null, null, null, null).get(0);

        assertThat(dto.wodType()).isEqualTo(WodType.CINDY);
        assertThat(dto.typeEquipement()).isEqualTo(TypeEquipement.WOD);
    }

    @Test
    void toDto_standardDefinition_wodTypeIsNull() {
        ExerciceDefinition def = buildDef(3L, "Squat barre", "Barbell Squat", MuscleGroup.QUADRICEPS);
        trouver(def);

        ExerciceDefinitionDto dto = service.search(null, null, null, null).get(0);

        assertThat(dto.wodType()).isNull();
    }

    // ── streamImage ───────────────────────────────────────────────────────────

    @Test
    void streamImage_invalidIndex_throwsIllegalArgument() {
        assertThatThrownBy(() -> service.streamImage(10L, 2, null))
                .isInstanceOfSatisfying(ErrorResponseException.class,
                        e -> assertThat(e.getStatusCode()).isEqualTo(HttpStatus.BAD_REQUEST));
        verifyNoInteractions(repository, recherche);
    }

    @Test
    void streamImage_exerciceNotFound_throwsNoSuchElement() {
        when(repository.existsById(99L)).thenReturn(false);

        assertThatThrownBy(() -> service.streamImage(99L, 0, null))
                .isInstanceOfSatisfying(ErrorResponseException.class,
                        e -> assertThat(e.getStatusCode()).isEqualTo(HttpStatus.NOT_FOUND));
    }

    @Test
    void streamImage_index0_imageDataNull_throwsNoSuchElement() {
        when(repository.existsById(12L)).thenReturn(true);
        when(repository.findImage0ById(12L)).thenReturn(null);

        assertThatThrownBy(() -> service.streamImage(12L, 0, null))
                .isInstanceOfSatisfying(ErrorResponseException.class,
                        e -> assertThat(e.getStatusCode()).isEqualTo(HttpStatus.NOT_FOUND));
    }

    @Test
    void streamImage_index1_imageDataNull_throwsNoSuchElement() {
        when(repository.existsById(12L)).thenReturn(true);
        when(repository.findImage1ById(12L)).thenReturn(null);

        assertThatThrownBy(() -> service.streamImage(12L, 1, null))
                .isInstanceOfSatisfying(ErrorResponseException.class,
                        e -> assertThat(e.getStatusCode()).isEqualTo(HttpStatus.NOT_FOUND));
    }

    @Test
    void streamImage_index0_returnsResource() {
        byte[] fakeData = "fake-image".getBytes();
        when(repository.existsById(10L)).thenReturn(true);
        when(repository.findImage0ById(10L)).thenReturn(fakeData);

        Resource res = service.streamImage(10L, 0, null);

        assertThat(res).isNotNull();
        assertThat(res.isReadable()).isTrue();
    }

    @Test
    void streamImage_index1_returnsResource() {
        byte[] fakeData = "fake-image".getBytes();
        when(repository.existsById(11L)).thenReturn(true);
        when(repository.findImage1ById(11L)).thenReturn(fakeData);

        Resource res = service.streamImage(11L, 1, null);

        assertThat(res).isNotNull();
        assertThat(res.isReadable()).isTrue();
    }
}
