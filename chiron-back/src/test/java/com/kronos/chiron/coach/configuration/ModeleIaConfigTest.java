package com.kronos.chiron.coach.configuration;

import static org.assertj.core.api.Assertions.assertThat;

import java.util.Map;
import org.junit.jupiter.api.Test;
import org.springframework.test.util.ReflectionTestUtils;

class ModeleIaConfigTest {

    @Test
    void parametres_openRouter_keepsHealthDataAwayFromTrainingAndTheCacheWarm() {
        Map<String, Object> champs = champs("https://openrouter.ai/api/v1");

        assertThat(champs).containsEntry("provider", Map.of("data_collection", "deny", "zdr", true))
                .containsEntry("session_id", "chiron-chat-42")
                .containsEntry("reasoning", Map.of("enabled", false));
    }

    @Test
    void parametres_anotherProvider_sendsNothingItWouldRefuse() {
        assertThat(champs("http://localhost:7777/v1")).isEmpty();
    }

    private static Map<String, Object> champs(String adresse) {
        ModeleIaConfig reglages = new ModeleIaConfig();
        ReflectionTestUtils.setField(reglages, "baseUrl", adresse);
        return reglages.parametres(42L).build().customParameters();
    }
}
