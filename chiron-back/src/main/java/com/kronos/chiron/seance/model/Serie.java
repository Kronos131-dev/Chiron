package com.kronos.chiron.seance.model;

import com.fasterxml.jackson.annotation.JsonIgnore;
import jakarta.persistence.*;
import lombok.*;

import java.util.ArrayList;
import java.util.List;
import java.util.UUID;

@Entity
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class Serie {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    private double poids;

    private int nombreReps;

    private String commentaire;

    @Column(name = "duree_min")
    private Double dureeMin;

    @Column(name = "distance_m")
    private Double distanceM;

    @Column(name = "allure_kmh")
    private Double allureKmh;

    @Column(name = "pente_pct")
    private Double pentePct;

    @Column(name = "calories")
    private Double calories;

    @Column(name = "course_trace_id")
    private Long courseTraceId;

    @Column(name = "video_cle")
    private UUID videoCle;

    @JsonIgnore
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "exercice_id")
    private Exercice exercice;

    @OneToMany(mappedBy = "serie", cascade = CascadeType.ALL, orphanRemoval = true)
    @org.hibernate.annotations.BatchSize(size = 500)
    @Builder.Default
    private List<Degressif> degressifs = new ArrayList<>();

    public void addDegressif(Degressif degressif) {
        degressifs.add(degressif);
        degressif.setSerie(this);
    }
}
