package com.kronos.chiron.auth.client;

public record IdentiteGoogle(String id, String email, boolean emailVerifie, String prenom, String nom) {
}
