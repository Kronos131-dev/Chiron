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
class SeanceDEssaiTest {

    @Container
    private static final PostgreSQLContainer<?> POSTGRES = new PostgreSQLContainer<>("postgres:16-alpine");

    private static JdbcTemplate jdbc;

    @BeforeAll
    static void migrerAvecDesComptes() {
        // Given
        jdbc = new JdbcTemplate(new DriverManagerDataSource(POSTGRES.getJdbcUrl(), POSTGRES.getUsername(),
                POSTGRES.getPassword()));
        flyway("94").migrate();
        athlete("vide");
        seance(athlete("pratiquant"), "Jambes", true, 0);
        seance(athlete("prevoyant"), "Mon programme", false, 4);

        // When
        flyway("95").migrate();
    }

    private static Flyway flyway(String cible) {
        return Flyway.configure().dataSource(POSTGRES.getJdbcUrl(), POSTGRES.getUsername(), POSTGRES.getPassword())
                .ignoreMigrationPatterns("*:missing").target(cible).load();
    }

    private static Long athlete(String nom) {
        return jdbc.queryForObject(
                "INSERT INTO utilisateur (username, password, role) VALUES (?, 'x', 'USER') RETURNING id",
                Long.class, nom);
    }

    private static void seance(Long athlete, String titre, boolean historique, int rang) {
        jdbc.update(
                "INSERT INTO seance (titre, utilisateur_id, historique, display_order, start_time) VALUES (?, ?, ?, ?, now())",
                titre, athlete, historique, rang);
    }

    private static List<String> programmes(String athlete) {
        return jdbc.queryForList("""
                SELECT s.titre FROM seance s JOIN utilisateur u ON u.id = s.utilisateur_id
                WHERE u.username = ? AND NOT s.historique ORDER BY s.display_order""", String.class, athlete);
    }

    @Test
    void journalVide_recoitLaSeanceEntiere() {
        assertThat(programmes("vide")).containsExactly("Full body test");
        assertThat(jdbc.queryForList("""
                SELECT d.external_id || ' ' || COUNT(serie.id) || 'x' || MIN(serie.nombre_reps)
                FROM seance s JOIN utilisateur u ON u.id = s.utilisateur_id
                JOIN exercice e ON e.seance_id = s.id JOIN exercice_definition d ON d.id = e.exercice_definition_id
                JOIN serie ON serie.exercice_id = e.id
                WHERE u.username = 'vide' GROUP BY d.external_id, e.display_order ORDER BY e.display_order""",
                String.class)).containsExactly("Leg_Press 3x10", "Dumbbell_Bench_Press 3x10",
                        "Wide-Grip_Lat_Pulldown 3x10", "Seated_Leg_Curl 3x12", "Side_Lateral_Raise 3x12",
                        "Crunches 3x15");
    }

    @Test
    void journalRempli_neRecoitRien() {
        assertThat(programmes("pratiquant")).isEmpty();
    }

    @Test
    void programmeDejaCompose_resteEnTete() {
        assertThat(programmes("prevoyant")).containsExactly("Mon programme", "Full body test");
    }
}
