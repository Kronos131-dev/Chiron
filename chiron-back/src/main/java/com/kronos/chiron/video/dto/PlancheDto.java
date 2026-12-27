package com.kronos.chiron.video.dto;

import java.util.List;

public record PlancheDto(byte[] jpeg, List<Double> instants) {
}
