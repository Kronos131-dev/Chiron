package com.kronos.chiron.nutrition.model;

import com.kronos.chiron.utilisateur.model.Utilisateur;
import jakarta.persistence.*;
import lombok.*;
import java.time.LocalDate;
import java.time.LocalDateTime;

@Entity
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class Consommation {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "utilisateur_id", nullable = false)
    private Utilisateur utilisateur;

    @Column(nullable = false)
    private LocalDate jour;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 24)
    private MomentRepas moment;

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

    @Column(length = 36)
    private String lot;

    @Column(name = "lot_nom", length = 160)
    private String lotNom;

    @Column(name = "repas_prevu_id")
    private Long repasPrevuId;

    @Column(length = 80)
    private String cle;

    @Column(name = "cree_le", nullable = false)
    private LocalDateTime creeLe;
}
