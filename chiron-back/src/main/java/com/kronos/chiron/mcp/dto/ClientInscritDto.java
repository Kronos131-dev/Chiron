package com.kronos.chiron.mcp.dto;

import com.fasterxml.jackson.annotation.JsonInclude;
import com.fasterxml.jackson.annotation.JsonProperty;
import java.util.List;

@JsonInclude(JsonInclude.Include.NON_NULL)
public record ClientInscritDto(@JsonProperty("client_id") String id, @JsonProperty("client_secret") String secret,
        @JsonProperty("client_secret_expires_at") Long secretExpireLe,
        @JsonProperty("client_id_issued_at") long creeLe, @JsonProperty("client_name") String nom,
        @JsonProperty("redirect_uris") List<String> redirections,
        @JsonProperty("grant_types") List<String> octrois, @JsonProperty("response_types") List<String> reponses,
        @JsonProperty("token_endpoint_auth_method") String authentification) {
}
