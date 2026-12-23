package com.kronos.chiron.utilisateur.dto;

public record UserInfoResponse(String username, String email, String prenom, String nom, String emailGoogle,
        boolean motDePasse) {
}
