package com.kronos.chiron.video.model;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.time.LocalDateTime;
import java.util.UUID;

@Entity
@Table(name = "video_serie")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class VideoSerie {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "utilisateur_id", nullable = false)
    private Long utilisateurId;

    @Column(nullable = false)
    private UUID cle;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 12)
    private EtatVideo etat;

    @Column(nullable = false)
    private long taille;

    @Enumerated(EnumType.STRING)
    @Column(length = 8)
    private Conteneur conteneur;

    @Column(name = "duree_ms")
    private Long dureeMs;

    private String exercice;

    @Column(name = "definition_id")
    private Long definitionId;

    private Double poids;

    private Integer reps;

    @Column(name = "cree_le", nullable = false)
    private LocalDateTime creeLe;
}
