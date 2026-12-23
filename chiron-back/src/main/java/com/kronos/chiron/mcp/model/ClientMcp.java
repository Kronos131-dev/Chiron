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

    public boolean accepte(String redirection) {
        return redirection != null && List.of(redirections.split("\n")).contains(redirection);
    }
}
