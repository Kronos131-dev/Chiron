package com.kronos.chiron.coach.dto;

import java.util.List;

public record ConversationMessageDto(String role, String content, List<ActionDto> actions) {
}
