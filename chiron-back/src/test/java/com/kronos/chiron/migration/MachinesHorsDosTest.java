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
class MachinesHorsDosTest {

    @Container
    private static final PostgreSQLContainer<?> POSTGRES = new PostgreSQLContainer<>("postgres:16-alpine");

    private static JdbcTemplate jdbc;
    private static List<Long> dejaLa;

    @BeforeAll
    static void migrerLaBibliotheque() {
        // Given
        jdbc = new JdbcTemplate(new DriverManagerDataSource(POSTGRES.getJdbcUrl(), POSTGRES.getUsername(),
                POSTGRES.getPassword()));
        flyway("98").migrate();
        dejaLa = jdbc.queryForList("SELECT id FROM exercice_definition", Long.class);

        // When
        flyway("99").migrate();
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

    @ParameterizedTest
    @CsvSource({"LEG_CURL, Machine Kneeling Leg Curl", "HIP_THRUST, Machine Standing Hip Thrust",
            "ABDUCTION, Machine Standing Hip Abduction", "PRESSE_A_CUISSES, Vertical Leg Press",
            "TIBIAS, Machine Tibialis Raise", "DEVELOPPE_EPAULES, Viking Press", "HACK_SQUAT, V-Squat",
            "DIPS, Machine Assisted Dip"})
    void ficheAjoutee_seRangeDansSonMouvement(String famille, String fiche) {
        assertThat(noms("variante_de IS NULL AND famille = '" + famille + "'")).containsExactly(fiche);
    }

    @ParameterizedTest
    @CsvSource({"Single-Arm Machine Chest Press, Machine Bench Press, Un bras, One arm",
            "Single-Arm Machine Shoulder Press, Machine Shoulder (Military) Press, Un bras, One arm",
            "Wide-Grip Leverage Chest Press, Leverage Chest Press, Prise large, Wide grip",
            "Super Incline Leverage Press, Leverage Incline Chest Press, Très incliné, Steep incline"})
    void optionAjoutee_seRangeSousSaFiche(String option, String fiche, String libelle, String libelleAnglais) {
        assertThat(jdbc.queryForList("""
                SELECT o.option_fr || '|' || o.option_en FROM exercice_definition o
                JOIN exercice_definition d ON d.id = o.variante_de
                WHERE o.nom_en = ? AND d.nom_en = ? AND o.famille = d.famille
                  AND o.muscle_principal = d.muscle_principal AND o.type_equipement = d.type_equipement""",
                String.class, option, fiche)).containsExactly(libelle + "|" + libelleAnglais);
    }

    @Test
    void machinesAjoutees_ontUneFicheCompleteDansLesDeuxLangues() {
        assertThat(noms("TRUE")).hasSize(12);
        assertThat(noms("""
                num_nulls(nom_fr, resume_fr, resume_en, mise_en_place_fr, mise_en_place_en, description_fr,
                          description_en, erreurs_fr, erreurs_en) > 0""")).isEmpty();
    }

    @Test
    void machinesAjoutees_ontDesMusclesSecondairesEtDesAlias() {
        assertThat(noms("""
                famille <> 'TIBIAS' AND NOT EXISTS (SELECT 1 FROM exercice_definition_muscles_secondaires m
                                                    WHERE m.exercice_definition_id = d.id)""")).isEmpty();
        assertThat(noms("""
                NOT EXISTS (SELECT 1 FROM exercice_definition_alias a
                            WHERE a.exercice_definition_id = d.id)""")).isEmpty();
    }

    @ParameterizedTest
    @CsvSource({"Hammer Strength V-Squat, V-Squat", "Assisted Dips, Machine Assisted Dip",
            "Booty Builder Standing Hip Thrust, Machine Standing Hip Thrust",
            "Hammer Strength Tibia Dorsi-Flexion, Machine Tibialis Raise",
            "Hammer Strength Iso-Lateral Wide Chest, Wide-Grip Leverage Chest Press"})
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
