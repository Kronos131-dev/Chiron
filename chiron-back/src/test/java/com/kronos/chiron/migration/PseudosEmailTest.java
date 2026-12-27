package com.kronos.chiron.migration;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import java.util.Map;
import org.flywaydb.core.Flyway;
import org.junit.jupiter.api.BeforeAll;
import org.junit.jupiter.api.Test;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.jdbc.datasource.DriverManagerDataSource;
import org.testcontainers.containers.PostgreSQLContainer;
import org.testcontainers.junit.jupiter.Container;
import org.testcontainers.junit.jupiter.Testcontainers;

/**
 * Replays V91 over accounts whose public username was an email address.
 */
@Testcontainers
class PseudosEmailTest {

    @Container
    static final PostgreSQLContainer<?> POSTGRES = new PostgreSQLContainer<>("postgres:16-alpine");

    private static JdbcTemplate jdbc;
    private static long sansEmail;
    private static long emailDifferent;
    private static long emailPrisAilleurs;
    private static long arobaseSeule;

    @BeforeAll
    static void migrerAvecDesPseudosEmail() {
        // Given
        jdbc = new JdbcTemplate(new DriverManagerDataSource(POSTGRES.getJdbcUrl(), POSTGRES.getUsername(),
                POSTGRES.getPassword()));
        flyway("90").migrate();
        sansEmail = creer("zoe@test.fr", null);
        emailDifferent = creer("max@test.fr", "max@autre.fr");
        emailPrisAilleurs = creer("Lea@test.fr", null);
        creer("lea", "lea@test.fr");
        arobaseSeule = creer("@bob", null);
        creer("athlete" + sansEmail, null);

        // When
        flyway("91").migrate();
    }

    private static Flyway flyway(String cible) {
        return Flyway.configure().dataSource(POSTGRES.getJdbcUrl(), POSTGRES.getUsername(), POSTGRES.getPassword())
                .ignoreMigrationPatterns("*:missing").target(cible).load();
    }

    private static long creer(String pseudo, String email) {
        return jdbc.queryForObject("INSERT INTO utilisateur (username, email) VALUES (?, ?) RETURNING id", Long.class,
                pseudo, email);
    }

    private static Map<String, Object> compte(long id) {
        return jdbc.queryForMap("SELECT username, email FROM utilisateur WHERE id = ?", id);
    }

    @Test
    void migration_pseudoEmailSansAdresse_gardeLEmailPourSeConnecter() {
        assertThat(compte(sansEmail)).containsEntry("username", "Athlete" + sansEmail + "_")
                .containsEntry("email", "zoe@test.fr");
    }

    @Test
    void migration_adresseDejaRenseignee_nEstPasRemplacee() {
        assertThat(compte(emailDifferent)).containsEntry("username", "Athlete" + emailDifferent)
                .containsEntry("email", "max@autre.fr");
    }

    @Test
    void migration_adresseDUnAutreCompte_nEstPasCopiee() {
        assertThat(compte(emailPrisAilleurs)).containsEntry("username", "Athlete" + emailPrisAilleurs)
                .containsEntry("email", null);
    }

    @Test
    void migration_pseudoAvecUneSimpleArobase_resteLeMeme() {
        assertThat(compte(arobaseSeule)).containsEntry("username", "@bob");
    }

    @Test
    void migration_nouveauPseudoEmail_estRefuseParLaBase() {
        assertThatThrownBy(() -> creer("nouveau@test.fr", null)).isInstanceOf(DataIntegrityViolationException.class);
    }
}
