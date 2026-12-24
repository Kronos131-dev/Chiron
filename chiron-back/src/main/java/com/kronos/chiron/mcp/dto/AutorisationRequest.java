package com.kronos.chiron.mcp.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record AutorisationRequest(@NotBlank String clientId, @NotBlank String redirection,
        @NotBlank @Size(max = 128) String defi,
        @NotBlank String methode, @Size(max = 2000) String etat, boolean accordee, Boolean lectureSeule) {

    public boolean enLectureSeule() {
        return Boolean.TRUE.equals(lectureSeule);
    }
}
