package com.kronos.chiron.mcp.dto;

public record EchangeRequest(String type, String code, String redirection, String verificateur, String renouvellement,
        String clientId, String clientSecret) {
}
