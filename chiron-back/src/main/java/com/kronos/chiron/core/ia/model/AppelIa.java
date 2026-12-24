package com.kronos.chiron.core.ia.model;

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

import java.math.BigDecimal;
import java.time.LocalDateTime;

@Entity
@Table(name = "appel_ia")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class AppelIa {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "utilisateur_id")
    private Long utilisateurId;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private UsageIa usage;

    @Column(nullable = false, length = 120)
    private String modele;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private IssueIa issue;

    @Column(name = "jetons_entree", nullable = false)
    private int jetonsEntree;

    @Column(name = "jetons_cache", nullable = false)
    private int jetonsCache;

    @Column(name = "jetons_sortie", nullable = false)
    private int jetonsSortie;

    @Builder.Default
    @Column(name = "cout_usd", nullable = false, precision = 12, scale = 8)
    private BigDecimal coutUsd = BigDecimal.ZERO;

    @Column(name = "duree_ms", nullable = false)
    private int dureeMs;

    @Column(name = "premier_mot_ms")
    private Integer premierMotMs;

    @Column(nullable = false)
    private int outils;

    @Column(name = "cree_le", nullable = false)
    private LocalDateTime creeLe;
}
