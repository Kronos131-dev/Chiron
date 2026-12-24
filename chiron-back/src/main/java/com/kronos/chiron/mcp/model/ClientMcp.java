package com.kronos.chiron.mcp.model;

import jakarta.persistence.*;
import lombok.*;
import java.time.LocalDateTime;
import java.util.List;

@Entity
@Table(name = "client_mcp")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class ClientMcp {

    private static final String RETOUR_DE_GOOGLE = ".googleusercontent.com/";

    @Id
    @Column(length = 64)
    private String id;

    @Column(nullable = false, length = 120)
    private String nom;

    @Column(nullable = false, columnDefinition = "TEXT")
    private String redirections;

    @Column(name = "secret_hash", length = 64)
    private String secretHash;

    @Column(name = "cree_le", nullable = false)
    private LocalDateTime creeLe;

    // WHY: OAuth 2.1 demande de renouveler le jeton d'un client sans secret à chaque usage. Google fait
    // exception : il attend le même jeton d'une fois sur l'autre et ignore celui qu'on lui rendrait.
    public boolean changeDeJeton() {
        return secretHash == null && !redirections.contains(RETOUR_DE_GOOGLE);
    }

    public boolean accepte(String redirection) {
        return redirection != null && List.of(redirections.split("\n")).contains(redirection);
    }
}
