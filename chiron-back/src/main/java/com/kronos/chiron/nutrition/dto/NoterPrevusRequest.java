package com.kronos.chiron.nutrition.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import java.util.List;

public record NoterPrevusRequest(@NotBlank @Size(max = 60) String cle,
        @NotEmpty @Size(max = 40) List<@NotNull Long> repasPrevuIds) {
}
