package com.kronos.chiron.core.ia;

import com.kronos.chiron.core.ia.model.UsageIa;
import lombok.Builder;

import java.time.Duration;
import java.util.List;
import java.util.Map;

@Builder(toBuilder = true)
public record DemandeStructuree(UsageIa usage, Long utilisateurId, String consigne, String texte, List<String> photos,
        Map<String, Object> schema, Duration delai) {

    private static final Duration DELAI_COURANT = Duration.ofSeconds(20);

    public DemandeStructuree {
        photos = photos == null ? List.of() : List.copyOf(photos);
        delai = delai == null ? DELAI_COURANT : delai;
    }
}
