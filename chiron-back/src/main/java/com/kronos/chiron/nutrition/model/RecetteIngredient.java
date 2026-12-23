package com.kronos.chiron.nutrition.model;

import jakarta.persistence.*;
import lombok.*;

@Entity
@Table(name = "recette_ingredient")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class RecetteIngredient {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "recette_id", nullable = false)
    private Recette recette;

    @Column(nullable = false)
    private int position;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "aliment_id", nullable = false)
    private Aliment aliment;

    @Column(name = "quantite_g", nullable = false)
    private double quantiteG;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 16)
    @Builder.Default
    private UniteMenagere unite = UniteMenagere.G;

    @Column(nullable = false)
    private double quantite;
}
