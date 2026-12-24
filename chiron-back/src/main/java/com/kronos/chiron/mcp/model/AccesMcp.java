package com.kronos.chiron.mcp.model;

import com.kronos.chiron.utilisateur.model.Utilisateur;
import jakarta.persistence.*;
import lombok.*;
import java.time.LocalDateTime;

@Entity
@Table(name = "acces_mcp")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class AccesMcp {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "client_id", nullable = false)
    private ClientMcp client;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "utilisateur_id", nullable = false)
    private Utilisateur utilisateur;

    @Column(name = "code_hash", length = 64)
    private String codeHash;

    @Column(name = "code_defi", length = 128)
    private String codeDefi;

    @Column(name = "code_redirection", columnDefinition = "TEXT")
    private String codeRedirection;

    @Column(name = "code_expire_le")
    private LocalDateTime codeExpireLe;

    @Column(name = "acces_hash", length = 64)
    private String accesHash;

    @Column(name = "acces_expire_le")
    private LocalDateTime accesExpireLe;

    @Column(name = "renouvellement_hash", length = 64)
    private String renouvellementHash;

    @Column(name = "renouvellement_expire_le")
    private LocalDateTime renouvellementExpireLe;

    @Column(name = "renouvellement_precedent_hash", length = 64)
    private String renouvellementPrecedentHash;

    @Column(name = "renouvele_le")
    private LocalDateTime renouveleLe;

    @Column(name = "sel_de_rotation", length = 64)
    private String selDeRotation;

    @Column(name = "lecture_seule", nullable = false)
    private boolean lectureSeule;

    @Column(name = "cree_le", nullable = false)
    private LocalDateTime creeLe;

    @Column(name = "utilise_le")
    private LocalDateTime utiliseLe;
}
