package com.kronos.chiron.nutrition.model;

import com.kronos.chiron.utilisateur.model.Utilisateur;
import jakarta.persistence.*;
import lombok.*;
import java.time.DayOfWeek;

@Entity
@Table(name = "repas_prevu")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class RepasPrevu {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "utilisateur_id", nullable = false)
    private Utilisateur utilisateur;

    @Enumerated(EnumType.STRING)
    @Column(name = "jour_semaine", nullable = false, length = 12)
    private DayOfWeek jourSemaine;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 24)
    private MomentRepas moment;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "aliment_id")
    private Aliment aliment;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "recette_id")
    private Recette recette;

    @Column(name = "quantite_g")
    private Double quantiteG;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 16)
    @Builder.Default
    private UniteMenagere unite = UniteMenagere.G;

    @Column(nullable = false)
    private double quantite;

    @Column(length = 80)
    private String cle;
}
