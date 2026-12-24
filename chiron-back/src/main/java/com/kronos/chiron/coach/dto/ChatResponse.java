package com.kronos.chiron.coach.dto;

import java.util.List;

public record ChatResponse(Long conversationId, String reply, List<ActionDto> actions) {
}
