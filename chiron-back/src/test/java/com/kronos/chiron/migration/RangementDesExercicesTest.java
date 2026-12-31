package com.kronos.chiron.migration;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatCode;

import com.kronos.chiron.exercice.model.Famille;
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
class RangementDesExercicesTest {

    private static final String IDENTITE = "SELECT id || ' ' || external_id || ' ' || nom_en FROM exercice_definition ORDER BY id";

    @Container
    private static final PostgreSQLContainer<?> POSTGRES = new PostgreSQLContainer<>("postgres:16-alpine");

    private static JdbcTemplate jdbc;
    private static List<String> avant;

    @BeforeAll
    static void migrerLaBibliotheque() {
        // Given
        jdbc = new JdbcTemplate(new DriverManagerDataSource(POSTGRES.getJdbcUrl(), POSTGRES.getUsername(),
                POSTGRES.getPassword()));
        flyway("96").migrate();
        avant = jdbc.queryForList(IDENTITE, String.class);

        // When
        flyway("latest").migrate();
    }

    private static Flyway flyway(String cible) {
        return Flyway.configure().dataSource(POSTGRES.getJdbcUrl(), POSTGRES.getUsername(), POSTGRES.getPassword())
                .ignoreMigrationPatterns("*:missing").target(cible).load();
    }

    private static List<String> noms(String condition) {
        return jdbc.queryForList("SELECT d.nom_en FROM exercice_definition d WHERE " + condition, String.class);
    }

    @Test
    void exercices_apresRangement_gardentLeurIdentifiantEtLeurNomAnglais() {
        assertThat(jdbc.queryForList(IDENTITE, String.class)).containsAll(avant);
    }

    @Test
    void exercicesDeMusculation_ontTousUneFamille_lesAutresAucune() {
        assertThat(noms("""
                (d.famille IS NULL)
                 IS DISTINCT FROM (d.mouvement IN ('ETIREMENT', 'MOBILITE', 'CARDIO', 'EXPLOSIF'))""")).isEmpty();
    }

    @Test
    void familles_enBase_sontToutesConnuesDuCode() {
        List<String> familles = jdbc.queryForList(
                "SELECT DISTINCT famille FROM exercice_definition WHERE famille IS NOT NULL", String.class);

        assertThatCode(() -> familles.forEach(Famille::valueOf)).doesNotThrowAnyException();
        assertThat(familles).hasSameSizeAs(Famille.values());
    }

    @Test
    void options_partagentLaFamilleEtLeMaterielDeLeurFiche_etPortentUnLibelleUnique() {
        assertThat(noms("num_nulls(d.variante_de, d.option_fr, d.option_en) NOT IN (0, 3)")).isEmpty();
        assertThat(noms("""
                EXISTS (SELECT 1 FROM exercice_definition tete WHERE tete.id = d.variante_de
                        AND (tete.variante_de IS NOT NULL OR tete.famille <> d.famille
                             OR tete.type_equipement <> d.type_equipement))""")).isEmpty();
        assertThat(jdbc.queryForList("""
                SELECT option_fr FROM exercice_definition WHERE variante_de IS NOT NULL
                GROUP BY variante_de, option_fr HAVING COUNT(*) > 1""", String.class)).isEmpty();
    }

    @ParameterizedTest
    @CsvSource({"Rowing haut à la machine Hammer Strength, Rowing haut à la machine à disques",
            "Rowing D.Y. à la machine Hammer Strength, Rowing en supination à la machine à disques",
            "Développé couché iso-latéral à la machine (Hammer Strength), Développé couché iso-latéral à la machine à disques"})
    void ancienNomDeMarque_meneEncoreALaFiche(String ancien, String actuel) {
        assertThat(jdbc.queryForList("""
                SELECT d.nom_fr FROM exercice_definition_alias a
                JOIN exercice_definition d ON d.id = a.exercice_definition_id
                WHERE a.alias = ?""", String.class, ancien)).containsExactly(actuel);
    }

    @Test
    void bibliotheque_apresRangement_neContientAucunNomEnDouble() {
        for (String colonne : List.of("nom_fr", "nom_en")) {
            List<String> doubles = jdbc.queryForList("SELECT cle FROM (SELECT regexp_replace(LOWER(" + colonne
                    + "), '[^[:alnum:]]+', '', 'g') AS cle FROM exercice_definition) n GROUP BY cle HAVING COUNT(*) > 1",
                    String.class);
            assertThat(doubles).as(colonne).isEmpty();
        }
    }
}
