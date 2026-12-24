package com.kronos.chiron.migration;

import static org.assertj.core.api.Assertions.assertThat;

import java.util.List;
import org.flywaydb.core.Flyway;
import org.junit.jupiter.api.BeforeAll;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.ValueSource;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.jdbc.datasource.DriverManagerDataSource;
import org.testcontainers.containers.PostgreSQLContainer;
import org.testcontainers.junit.jupiter.Container;
import org.testcontainers.junit.jupiter.Testcontainers;

@Testcontainers
class FichesExercicesTest {

    private static final String EXERCICE_MAISON = "Exercice maison";

    @Container
    private static final PostgreSQLContainer<?> POSTGRES = new PostgreSQLContainer<>("postgres:16-alpine");

    private static JdbcTemplate jdbc;

    @BeforeAll
    static void migrerUneBibliothequeAvecUnExerciceMaison() {
        // Given
        jdbc = new JdbcTemplate(new DriverManagerDataSource(POSTGRES.getJdbcUrl(), POSTGRES.getUsername(),
                POSTGRES.getPassword()));
        flyway("85").migrate();
        jdbc.update("INSERT INTO exercice_definition (nom_en, description_fr) VALUES (?, 'Mon texte')",
                EXERCICE_MAISON);

        // When
        flyway("86").migrate();
    }

    private static Flyway flyway(String cible) {
        return Flyway.configure().dataSource(POSTGRES.getJdbcUrl(), POSTGRES.getUsername(), POSTGRES.getPassword())
                .ignoreMigrationPatterns("*:missing").target(cible).load();
    }

    @Test
    void bibliotheque_apresMigration_nAPlusDeFicheIncomplete() {
        assertThat(jdbc.queryForList("""
                SELECT nom_en FROM exercice_definition
                WHERE external_id IS NOT NULL
                  AND num_nulls(resume_fr, resume_en, mise_en_place_fr, mise_en_place_en, description_fr,
                                description_en, erreurs_fr, erreurs_en) > 0""", String.class)).isEmpty();
    }

    @ParameterizedTest
    @ValueSource(strings = {"mise_en_place", "description", "erreurs"})
    void consignes_enFrancaisEtEnAnglais_sontUneParLigneEtEnNombreEgal(String partie) {
        List<Integer> ecarts = jdbc.queryForList("""
                SELECT array_length(string_to_array(%1$s_fr, E'\\n'), 1)
                     - array_length(string_to_array(%1$s_en, E'\\n'), 1)
                FROM exercice_definition WHERE external_id IS NOT NULL""".formatted(partie), Integer.class);

        assertThat(ecarts).hasSizeGreaterThan(1000).allMatch(ecart -> ecart == 0);
    }

    @Test
    void fiches_enFrancais_tutoientLAthlete() {
        assertThat(jdbc.queryForList("""
                SELECT nom_en FROM exercice_definition
                WHERE external_id IS NOT NULL
                  AND concat_ws(' ', resume_fr, mise_en_place_fr, description_fr, erreurs_fr)
                      ~* '\\m(vous|votre|vos)\\M'""", String.class)).isEmpty();
    }

    @Test
    void exerciceHorsBibliotheque_gardeSonTexte() {
        assertThat(jdbc.queryForObject("SELECT description_fr FROM exercice_definition WHERE nom_en = ?",
                String.class, EXERCICE_MAISON)).isEqualTo("Mon texte");
    }
}
