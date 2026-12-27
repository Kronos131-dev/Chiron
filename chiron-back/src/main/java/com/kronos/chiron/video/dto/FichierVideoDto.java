package com.kronos.chiron.video.dto;

import java.nio.file.Path;

public record FichierVideoDto(Path chemin, String typeMime) {
}
