package com.kronos.chiron.nutrition.dto;

import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

public record AnalyseRepasRequest(@Size(max = 1000) String texte,
        @Size(max = 6_000_000) @Pattern(regexp = "data:image/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+") String photo) {
}
