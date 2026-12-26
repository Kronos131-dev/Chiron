package com.kronos.chiron.salle.dto;

import jakarta.validation.constraints.Size;

public record RepereRequest(@Size(max = 120) String repere) {
}
