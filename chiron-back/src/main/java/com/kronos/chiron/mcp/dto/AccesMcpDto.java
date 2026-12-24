package com.kronos.chiron.mcp.dto;

import java.time.LocalDateTime;

public record AccesMcpDto(Long id, String nom, LocalDateTime creeLe, LocalDateTime utiliseLe, boolean lectureSeule) {
}
