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

/**
 * Replays the exercise library merge (V68) over a database that already holds sessions.
 *
 * The foreign key from exercice to exercice_definition is ON DELETE SET NULL: deleting an
 * absorbed record before repointing its sessions would silently cut athletes from their history.
 */
@Testcontainers
class FusionBibliothequeTest {

    @Container
    static final PostgreSQLContainer<?> POSTGRES = new PostgreSQLContainer<>("postgres:16-alpine");

    private static JdbcTemplate jdbc;
    private static Long exerciceId;
    private static long usageAvant;

    @BeforeAll
    static void migrerAvecUneSeanceExistante() {
        // Given
        jdbc = new JdbcTemplate(new DriverManagerDataSource(POSTGRES.getJdbcUrl(), POSTGRES.getUsername(),
                POSTGRES.getPassword()));
        flyway("67").migrate();
        exerciceId = jdbc.queryForObject("""
                INSERT INTO exercice (nom, display_order, exercice_definition_id)
                SELECT 'Squat complet', 0, id FROM exercice_definition WHERE external_id = 'Barbell_Full_Squat'
                RETURNING id""", Long.class);
        usageAvant = jdbc.queryForObject("SELECT SUM(usage_count) FROM exercice_definition", Long.class);

        // When
        flyway("68").migrate();
    }

    private static Flyway flyway(String cible) {
        return Flyway.configure().dataSource(POSTGRES.getJdbcUrl(), POSTGRES.getUsername(), POSTGRES.getPassword())
                .ignoreMigrationPatterns("*:missing").target(cible).load();
    }

    @Test
    void fusion_seanceSurUneFicheAbsorbee_laRattacheALaFicheGardee() {
        String fiche = jdbc.queryForObject("""
                SELECT d.external_id FROM exercice e JOIN exercice_definition d ON d.id = e.exercice_definition_id
                WHERE e.id = ?""", String.class, exerciceId);
        assertThat(fiche).isEqualTo("Barbell_Squat");
    }

    @Test
    void fusion_nomDUneFicheAbsorbee_resteTrouvableParAlias() {
        List<String> alias = jdbc.queryForList("""
                SELECT LOWER(a.alias) FROM exercice_definition_alias a
                JOIN exercice_definition d ON d.id = a.exercice_definition_id
                WHERE d.external_id = 'Barbell_Squat'""", String.class);
        assertThat(alias).contains("barbell full squat", "back squat");
    }

    @Test
    void fusion_compteursDUsage_sontCumulesSansPerte() {
        assertThat(jdbc.queryForObject("SELECT SUM(usage_count) FROM exercice_definition", Long.class))
                .isEqualTo(usageAvant);
    }

    @Test
    void fusion_bibliotheque_neContientAucunNomEnDouble() {
        for (String colonne : List.of("nom_fr", "nom_en")) {
            List<String> doubles = jdbc.queryForList("SELECT cle FROM (SELECT regexp_replace(LOWER(" + colonne
                    + "), '[^[:alnum:]]+', '', 'g') AS cle FROM exercice_definition) n GROUP BY cle HAVING COUNT(*) > 1",
                    String.class);
            assertThat(doubles).as(colonne).isEmpty();
        }
    }

    @Test
    void fusion_chaqueFiche_estClasseeEtNommee() {
        Integer incompletes = jdbc.queryForObject("""
                SELECT COUNT(*) FROM exercice_definition
                WHERE nom_fr IS NULL OR mouvement IS NULL OR type_equipement IS NULL OR muscle_principal IS NULL""",
                Integer.class);
        assertThat(incompletes).isZero();
    }
}
