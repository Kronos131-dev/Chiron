package com.kronos.chiron.mcp.dto;

import com.fasterxml.jackson.annotation.JsonInclude;
import com.fasterxml.jackson.annotation.JsonProperty;

@JsonInclude(JsonInclude.Include.NON_NULL)
public record JetonsDto(@JsonProperty("access_token") String acces, @JsonProperty("token_type") String type,
        @JsonProperty("expires_in") Long dureeS, @JsonProperty("refresh_token") String renouvellement,
        @JsonProperty("scope") String portee, @JsonProperty("error") String erreur) {

    public static JetonsDto refus(String erreur) {
        return new JetonsDto(null, null, null, null, null, erreur);
    }
}
