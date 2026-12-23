package com.kronos.chiron.migration;

import static org.assertj.core.api.Assertions.assertThat;

import java.util.Map;
import org.flywaydb.core.Flyway;
import org.junit.jupiter.api.BeforeAll;
import org.junit.jupiter.api.Test;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.jdbc.datasource.DriverManagerDataSource;
import org.testcontainers.containers.PostgreSQLContainer;
import org.testcontainers.junit.jupiter.Container;
import org.testcontainers.junit.jupiter.Testcontainers;

@Testcontainers
class ChargesExerciceTest {

    @Container
    private static final PostgreSQLContainer<?> POSTGRES = new PostgreSQLContainer<>("postgres:16-alpine");

    private static JdbcTemplate jdbc;

    @BeforeAll
    static void migrerAvecUnHistorique() {
        // Given
        jdbc = new JdbcTemplate(new DriverManagerDataSource(POSTGRES.getJdbcUrl(), POSTGRES.getUsername(),
                POSTGRES.getPassword()));
        flyway("73").migrate();
        athlete("parDefaut", true, false);
        athlete("autreReglage", false, true);

        // When
        flyway("74").migrate();
    }

    private static Flyway flyway(String cible) {
        return Flyway.configure().dataSource(POSTGRES.getJdbcUrl(), POSTGRES.getUsername(), POSTGRES.getPassword())
                .ignoreMigrationPatterns("*:missing").target(cible).load();
    }

    private static void athlete(String nom, boolean parHaltere, boolean parCote) {
        Long id = jdbc.queryForObject("""
                INSERT INTO utilisateur (username, password, role, poids_haltere_par_implement, poids_machine_par_cote)
                VALUES (?, 'x', 'USER', ?, ?) RETURNING id""", Long.class, nom, parHaltere, parCote);
        Long seance = jdbc.queryForObject("""
                INSERT INTO seance (titre, utilisateur_id, historique, start_time)
                VALUES (?, ?, TRUE, now()) RETURNING id""", Long.class, nom, id);
        exercice(seance, "Incline Dumbbell Press", false);
        exercice(seance, "Dumbbell Goblet Squat", false);
        exercice(seance, "Dumbbell Lunges", false);
        exercice(seance, "Leg Press", false);
        exercice(seance, "Dumbbell Bicep Curl", true);
        exercice(seance, "Machine Assisted Pull Up", false);
    }

    private static void exercice(Long seance, String nom, boolean unilateral) {
        jdbc.update("""
                INSERT INTO exercice (nom, display_order, seance_id, unilateral, exercice_definition_id)
                SELECT nom_en, 0, ?, ?, id FROM exercice_definition WHERE nom_en = ?""", seance, unilateral, nom);
    }

    private static Map<String, Object> apres(String athlete, String exercice) {
        return jdbc.queryForMap("""
                SELECT e.charges, e.unilateral FROM exercice e JOIN seance s ON s.id = e.seance_id
                WHERE s.titre = ? AND e.nom = ?""", athlete, exercice);
    }

    @Test
    void halteres_selonLeMouvement_enComptentUneOuDeux() {
        assertThat(apres("parDefaut", "Incline Dumbbell Press")).containsEntry("charges", 2);
        assertThat(apres("parDefaut", "Dumbbell Goblet Squat")).containsEntry("charges", 1);
        assertThat(apres("parDefaut", "Dumbbell Bicep Curl")).containsEntry("charges", 1);
    }

    @Test
    void fentes_deviennentUnilaterales_avecDeuxHalteres() {
        assertThat(apres("parDefaut", "Dumbbell Lunges")).containsEntry("charges", 2).containsEntry("unilateral", true);
    }

    @Test
    void ancienReglage_estFigeDansLHistorique() {
        assertThat(apres("autreReglage", "Incline Dumbbell Press")).containsEntry("charges", 1);
        assertThat(apres("autreReglage", "Leg Press")).containsEntry("charges", 2);
        assertThat(apres("parDefaut", "Leg Press")).containsEntry("charges", 1);
    }

    @Test
    void machineAssistee_neCompteAucuneChargeSoulevee() {
        assertThat(apres("autreReglage", "Machine Assisted Pull Up")).containsEntry("charges", 0);
    }
}
