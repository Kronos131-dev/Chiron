package com.kronos.chiron.migration;

import static org.assertj.core.api.Assertions.assertThat;

import java.util.List;
import org.flywaydb.core.Flyway;
import org.junit.jupiter.api.BeforeAll;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.jdbc.datasource.DriverManagerDataSource;
import org.testcontainers.containers.PostgreSQLContainer;
import org.testcontainers.junit.jupiter.Container;
import org.testcontainers.junit.jupiter.Testcontainers;

@Testcontainers
class MachinesDeDosTest {

    @Container
    private static final PostgreSQLContainer<?> POSTGRES = new PostgreSQLContainer<>("postgres:16-alpine");

    private static JdbcTemplate jdbc;
    private static List<Long> dejaLa;

    @BeforeAll
    static void migrerLaBibliotheque() {
        // Given
        jdbc = new JdbcTemplate(new DriverManagerDataSource(POSTGRES.getJdbcUrl(), POSTGRES.getUsername(),
                POSTGRES.getPassword()));
        flyway("95").migrate();
        dejaLa = jdbc.queryForList("SELECT id FROM exercice_definition", Long.class);

        // When
        flyway("96").migrate();
    }

    private static Flyway flyway(String cible) {
        return Flyway.configure().dataSource(POSTGRES.getJdbcUrl(), POSTGRES.getUsername(), POSTGRES.getPassword())
                .ignoreMigrationPatterns("*:missing").target(cible).load();
    }

    private static List<String> noms(String condition) {
        String connus = String.join(",", dejaLa.stream().map(String::valueOf).toList());
        return jdbc.queryForList(
                "SELECT nom_en FROM exercice_definition d WHERE id NOT IN (" + connus + ") AND " + condition,
                String.class);
    }

    @Test
    void machinesAjoutees_sontDesTiragesDeDosSurMachine() {
        assertThat(noms("muscle_principal = 'DOS' AND type_equipement = 'MACHINE' AND mouvement = 'TIRAGE'"))
                .containsExactlyInAnyOrder("Iso-Lateral Front Lat Pulldown",
                        "Single-Arm Iso-Lateral Front Lat Pulldown", "Machine Lat Pulldown",
                        "Machine Vertical Traction", "Iso-Lateral Low Row", "Single-Arm Iso-Lateral Low Row",
                        "Iso-Lateral D.Y. Row", "Machine Wide-Grip Row");
    }

    @Test
    void machinesAjoutees_ontUneFicheCompleteDansLesDeuxLangues() {
        assertThat(noms("""
                num_nulls(nom_fr, resume_fr, resume_en, mise_en_place_fr, mise_en_place_en, description_fr,
                          description_en, erreurs_fr, erreurs_en) > 0""")).isEmpty();
    }

    @Test
    void machinesAjoutees_ontDesMusclesSecondairesEtDesAlias() {
        assertThat(noms("""
                (NOT EXISTS (SELECT 1 FROM exercice_definition_muscles_secondaires m
                             WHERE m.exercice_definition_id = d.id)
                 OR NOT EXISTS (SELECT 1 FROM exercice_definition_alias a
                                WHERE a.exercice_definition_id = d.id))""")).isEmpty();
    }

    @ParameterizedTest
    @CsvSource({"Hammer Strength Low Row, Iso-Lateral Low Row",
            "Technogym Vertical Traction, Machine Vertical Traction",
            "Upper Back Machine, Machine Wide-Grip Row", "MTS High Row, Leverage High Row",
            "Hammer Strength Iso-Lateral Wide Pulldown, Lever Lateral Wide Pulldown"})
    void nomEcritSurLaMachine_meneAUneSeuleFiche(String etiquette, String fiche) {
        assertThat(jdbc.queryForList("""
                SELECT d.nom_en FROM exercice_definition_alias a
                JOIN exercice_definition d ON d.id = a.exercice_definition_id
                WHERE a.alias = ?""", String.class, etiquette)).containsExactly(fiche);
    }

    @Test
    void bibliotheque_apresMigration_neContientAucunNomEnDouble() {
        for (String colonne : List.of("nom_fr", "nom_en")) {
            List<String> doubles = jdbc.queryForList("SELECT cle FROM (SELECT regexp_replace(LOWER(" + colonne
                    + "), '[^[:alnum:]]+', '', 'g') AS cle FROM exercice_definition) n GROUP BY cle HAVING COUNT(*) > 1",
                    String.class);
            assertThat(doubles).as(colonne).isEmpty();
        }
    }
}
