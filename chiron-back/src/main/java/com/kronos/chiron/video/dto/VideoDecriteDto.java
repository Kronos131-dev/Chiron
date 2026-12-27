package com.kronos.chiron.video.dto;

import com.kronos.chiron.video.model.EtatVideo;

import java.time.LocalDateTime;

public record VideoDecriteDto(Long id, EtatVideo etat, int recuPct, String exercice, Long definitionId, String serie,
        Long dureeMs, LocalDateTime faiteLe) {
}
