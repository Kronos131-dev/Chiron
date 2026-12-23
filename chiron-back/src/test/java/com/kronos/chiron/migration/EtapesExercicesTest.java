package com.kronos.chiron.migration;

import static org.assertj.core.api.Assertions.assertThat;

import java.util.List;
import org.flywaydb.core.Flyway;
import org.junit.jupiter.api.BeforeAll;
import org.junit.jupiter.api.Test;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.jdbc.datasource.DriverManagerDataSource;
import org.testcontainers.containers.PostgreSQLContainer;
import org.testcontainers.junit.jupiter.Container;
import org.testcontainers.junit.jupiter.Testcontainers;

@Testcontainers
class EtapesExercicesTest {

    private static final String TEXTE_DEJA_ECRIT = "Texte déjà écrit";

    @Container
    private static final PostgreSQLContainer<?> POSTGRES = new PostgreSQLContainer<>("postgres:16-alpine");

    private static JdbcTemplate jdbc;

    private static List<String> descriptionsAvant;

    @BeforeAll
    static void migrerSurUneBibliothequeIncomplete() {
        // Given
        jdbc = new JdbcTemplate(new DriverManagerDataSource(POSTGRES.getJdbcUrl(), POSTGRES.getUsername(),
                POSTGRES.getPassword()));
        flyway("78").migrate();
        jdbc.update("UPDATE exercice_definition SET description_fr = ? WHERE external_id = 'Push_Press'",
                TEXTE_DEJA_ECRIT);
        descriptionsAvant = descriptionsRemplies();

        // When
        flyway("79").migrate();
    }

    private static Flyway flyway(String cible) {
        return Flyway.configure().dataSource(POSTGRES.getJdbcUrl(), POSTGRES.getUsername(), POSTGRES.getPassword())
                .ignoreMigrationPatterns("*:missing").target(cible).load();
    }

    private static List<String> descriptionsRemplies() {
        return jdbc.queryForList("""
                SELECT external_id || description_fr FROM exercice_definition
                WHERE COALESCE(btrim(description_fr), '') <> '' ORDER BY id""", String.class);
    }

    @Test
    void bibliotheque_apresMigration_nAPlusDExerciceSansEtapes() {
        assertThat(jdbc.queryForList("""
                SELECT nom_en FROM exercice_definition
                WHERE COALESCE(btrim(description_fr), '') = '' OR COALESCE(btrim(description_en), '') = ''""",
                String.class)).isEmpty();
    }

    @Test
    void descriptions_dejaRemplies_restentIntactes() {
        assertThat(descriptionsRemplies()).containsAll(descriptionsAvant);
        assertThat(jdbc.queryForObject(
                "SELECT description_fr FROM exercice_definition WHERE external_id = 'Push_Press'", String.class))
                .isEqualTo(TEXTE_DEJA_ECRIT);
    }

    @Test
    void etapes_enFrancaisEtEnAnglais_sontUneParLigneEtEnNombreEgal() {
        List<Integer> ecarts = jdbc.queryForList("""
                SELECT array_length(string_to_array(description_fr, E'\\n'), 1)
                     - array_length(string_to_array(description_en, E'\\n'), 1)
                FROM exercice_definition WHERE external_id LIKE 'movekit:%'""", Integer.class);

        assertThat(ecarts).isNotEmpty().allMatch(ecart -> ecart == 0);
    }
}
