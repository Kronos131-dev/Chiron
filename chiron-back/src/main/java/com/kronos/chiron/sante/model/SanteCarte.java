package com.kronos.chiron.sante.model;

import com.kronos.chiron.utilisateur.model.Utilisateur;

import jakarta.persistence.*;
import lombok.*;

@Entity
@Table(name = "sante_carte", uniqueConstraints = @UniqueConstraint(name = "uk_sante_carte_user_cle", columnNames = {
        "utilisateur_id", "cle"}))
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class SanteCarte {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "utilisateur_id", nullable = false)
    private Utilisateur utilisateur;

    @Column(nullable = false, length = 40)
    private String cle;

    @Column(nullable = false)
    private int rang;

    @Column(nullable = false)
    private boolean large;

    @Column(nullable = false)
    private boolean visible;
}
