package com.kronos.chiron.nutrition.model;

import com.kronos.chiron.utilisateur.model.Utilisateur;
import jakarta.persistence.*;
import lombok.*;

@Entity
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class Aliment {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, length = 300)
    private String nom;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 24)
    private SourceAliment source;

    @Column(name = "code_externe", length = 64)
    private String codeExterne;

    @Column(length = 80)
    private String groupe;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "proprietaire_id")
    private Utilisateur proprietaire;

    @Column(nullable = false)
    @Builder.Default
    private boolean archive = false;

    @Column(name = "portion_g")
    private Double portionG;

    @Column(nullable = false)
    private double kcal;

    @Column(nullable = false)
    private double proteines;

    @Column(nullable = false)
    private double glucides;

    @Column(nullable = false)
    private double lipides;

    private Double fibres;

    private Double sucres;

    private Double satures;

    private Double sel;

    @Embedded
    private Micronutriments micronutriments;

    public boolean visiblePar(Long utilisateurId) {
        return proprietaire == null || proprietaire.getId().equals(utilisateurId);
    }
}
