package com.kronos.chiron.salle.model;

import com.kronos.chiron.utilisateur.model.Utilisateur;
import jakarta.persistence.CascadeType;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.OneToMany;
import jakarta.persistence.OrderBy;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;
import org.hibernate.annotations.BatchSize;

import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;
import java.util.Optional;

@Entity
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class Salle {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "utilisateur_id", nullable = false)
    private Utilisateur utilisateur;

    @Column(nullable = false, length = 80)
    private String nom;

    @Column(name = "cree_le", nullable = false)
    private LocalDateTime creeLe;

    @OneToMany(mappedBy = "salle", cascade = CascadeType.ALL, orphanRemoval = true)
    @OrderBy("id ASC")
    @BatchSize(size = 50)
    @Builder.Default
    private List<SalleExercice> exercices = new ArrayList<>();

    public Optional<SalleExercice> exercice(Long definitionId) {
        return exercices.stream().filter(range -> range.getDefinitionId().equals(definitionId)).findFirst();
    }

    public void ranger(Long definitionId, String repere) {
        exercice(definitionId).ifPresentOrElse(range -> range.setRepere(repere), () -> exercices
                .add(SalleExercice.builder().salle(this).definitionId(definitionId).repere(repere).build()));
    }

    public void retirer(Long definitionId) {
        exercices.removeIf(range -> range.getDefinitionId().equals(definitionId));
    }
}
