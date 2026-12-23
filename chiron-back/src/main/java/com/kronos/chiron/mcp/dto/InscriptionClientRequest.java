package com.kronos.chiron.mcp.dto;

import com.fasterxml.jackson.annotation.JsonProperty;
import java.util.List;

public record InscriptionClientRequest(@JsonProperty("client_name") String nom,
        @JsonProperty("redirect_uris") List<String> redirections,
        @JsonProperty("token_endpoint_auth_method") String authentification) {
}
