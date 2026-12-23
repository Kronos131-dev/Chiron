package com.kronos.chiron.auth.dto;

public record SessionGoogleDto(String token, InscriptionGoogleDto inscription) {

    public static SessionGoogleDto ouverte(String token) {
        return new SessionGoogleDto(token, null);
    }

    public static SessionGoogleDto aInscrire(InscriptionGoogleDto inscription) {
        return new SessionGoogleDto(null, inscription);
    }
}
