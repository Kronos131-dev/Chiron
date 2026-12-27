package com.kronos.chiron.video.dto;

import com.kronos.chiron.video.model.EtatVideo;

import java.time.LocalDateTime;
import java.util.UUID;

public record VideoDto(Long id, UUID cle, EtatVideo etat, long taille, long recus, Long dureeMs, LocalDateTime creeLe,
        String lien) {
}
