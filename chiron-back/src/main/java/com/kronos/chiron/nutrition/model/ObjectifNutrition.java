package com.kronos.chiron.nutrition.model;

import com.kronos.chiron.utilisateur.model.Utilisateur;
import jakarta.persistence.*;
import lombok.*;
import java.time.LocalDate;

@Entity
@Table(name = "objectif_nutrition")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class ObjectifNutrition {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "utilisateur_id", nullable = false)
    private Utilisateur utilisateur;

    @Column(nullable = false)
    private LocalDate depuis;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 16)
    private NiveauActivite activite;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 16)
    private ButNutrition but;

    @Column(nullable = false)
    @Builder.Default
    private boolean automatique = true;

    @Column(nullable = false)
    private double kcal;

    @Column(nullable = false)
    private double proteines;

    @Column(nullable = false)
    private double glucides;

    @Column(nullable = false)
    private double lipides;
}
