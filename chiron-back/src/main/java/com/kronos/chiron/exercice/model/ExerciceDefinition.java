package com.kronos.chiron.exercice.model;

import com.kronos.chiron.seance.model.CardioType;
import com.kronos.chiron.seance.model.WodType;

import jakarta.persistence.*;
import lombok.*;
import org.hibernate.annotations.BatchSize;

import java.util.ArrayList;
import java.util.List;

@Entity
@Table(name = "exercice_definition")
@org.hibernate.annotations.BatchSize(size = 30)
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class ExerciceDefinition {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    private String nomFr;

    @Column(nullable = false)
    private String nomEn;

    @Column(columnDefinition = "TEXT")
    private String descriptionFr;

    @Column(columnDefinition = "TEXT")
    private String descriptionEn;

    private String gifPath;

    @Enumerated(EnumType.STRING)
    private MuscleGroup musclePrincipal;

    @ElementCollection(fetch = FetchType.EAGER)
    @CollectionTable(name = "exercice_definition_muscles_secondaires", joinColumns = @JoinColumn(name = "exercice_definition_id"))
    @Enumerated(EnumType.STRING)
    @Column(name = "muscle")
    @BatchSize(size = 50)
    @Builder.Default
    private List<MuscleGroup> musclesSecondaires = new ArrayList<>();

    @Enumerated(EnumType.STRING)
    private TypeEquipement typeEquipement;

    @Enumerated(EnumType.STRING)
    private NiveauDifficulte difficulte;

    @Enumerated(EnumType.STRING)
    @Column(name = "cardio_type", length = 32)
    private CardioType cardioType;

    @Enumerated(EnumType.STRING)
    @Column(name = "wod_type", length = 32)
    private WodType wodType;

    @Enumerated(EnumType.STRING)
    @Column(length = 32)
    private MouvementType mouvement;

    @Enumerated(EnumType.STRING)
    @Column(length = 32)
    private Famille famille;

    @Column(name = "variante_de")
    private Long varianteDe;

    @Column(length = 60)
    private String optionFr;

    @Column(length = 60)
    private String optionEn;

    @Column(nullable = false)
    @Builder.Default
    private boolean unilateral = false;

    @Column(nullable = false)
    @Builder.Default
    private int charges = 1;

    @Column(columnDefinition = "TEXT")
    private String resumeFr;

    @Column(columnDefinition = "TEXT")
    private String resumeEn;

    @Column(columnDefinition = "TEXT")
    private String miseEnPlaceFr;

    @Column(columnDefinition = "TEXT")
    private String miseEnPlaceEn;

    @Column(columnDefinition = "TEXT")
    private String erreursFr;

    @Column(columnDefinition = "TEXT")
    private String erreursEn;

    @Column(length = 100)
    private String movekitSlug;

    @ElementCollection
    @CollectionTable(name = "exercice_definition_alias", joinColumns = @JoinColumn(name = "exercice_definition_id"))
    @Column(name = "alias", nullable = false)
    @BatchSize(size = 500)
    @Builder.Default
    private List<String> alias = new ArrayList<>();

    @Column(unique = true)
    private String externalId;

    @Column(name = "usage_count", nullable = false)
    @Builder.Default
    private Long usageCount = 0L;

    public String nomAffiche() {
        return nomFr != null ? nomFr : nomEn;
    }
}
