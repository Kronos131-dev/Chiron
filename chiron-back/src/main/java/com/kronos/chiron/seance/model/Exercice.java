package com.kronos.chiron.seance.model;

import com.kronos.chiron.exercice.model.ExerciceDefinition;

import com.fasterxml.jackson.annotation.JsonIgnore;
import jakarta.persistence.*;
import lombok.*;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;

@Entity
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class Exercice {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    private String nom;

    private String commentaire;

    @Column(name = "unilateral", nullable = false)
    @Builder.Default
    private boolean unilateral = false;

    @Column(name = "charges", nullable = false)
    @Builder.Default
    private int charges = 1;

    @Column(name = "display_order", nullable = false)
    private int displayOrder;

    @Column(name = "block_id")
    private Long blockId;

    @Column(name = "block_type", length = 16)
    private String blockType;

    @Column(name = "repos_secondes")
    private Integer reposSecondes;

    private LocalDateTime startTime;

    private LocalDateTime endTime;

    @JsonIgnore
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "seance_id")
    private Seance seance;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "exercice_definition_id")
    private ExerciceDefinition definition;

    // WHY: sans ordre demandé, PostgreSQL rend une ligne modifiée après les autres. Attacher une vidéo à la
    // première série la ferait passer en dernier dans le journal.
    @OneToMany(mappedBy = "exercice", cascade = CascadeType.ALL, orphanRemoval = true)
    @OrderBy("id ASC")
    @org.hibernate.annotations.BatchSize(size = 500)
    @Builder.Default
    private List<Serie> series = new ArrayList<>();

    public LocalDateTime faitLe() {
        return startTime != null || seance == null ? startTime : seance.getStartTime();
    }

    public void addSerie(Serie serie) {
        if (this.series == null) {
            this.series = new ArrayList<>();
        }
        this.series.add(serie);
        serie.setExercice(this);
    }
}
