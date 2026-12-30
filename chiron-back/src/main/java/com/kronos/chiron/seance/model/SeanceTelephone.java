package com.kronos.chiron.seance.model;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.time.LocalDateTime;

@Entity
@Table(name = "seance_telephone")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class SeanceTelephone {

    @Id
    @Column(name = "utilisateur_id")
    private Long utilisateurId;

    @Column(nullable = false, length = 80)
    private String cle;

    @Column(nullable = false, columnDefinition = "TEXT")
    private String contenu;

    @Column(name = "vue_le", nullable = false)
    private LocalDateTime vueLe;
}
