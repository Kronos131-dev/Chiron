package com.kronos.chiron.nutrition.dto;

import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

import java.util.List;

public record AnalyseRepasRequest(@Size(max = 1000) String texte,
        @Size(max = 6_000_000) @Pattern(regexp = PHOTO) String photo,
        @Size(max = 3) List<@NotNull @Size(max = 6_000_000) @Pattern(regexp = PHOTO) String> photos,
        @Size(max = 5) String langue) {

    public static final String PHOTO = "data:image/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+";
}
