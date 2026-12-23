package com.kronos.chiron.nutrition.persistence;

import org.springframework.beans.factory.annotation.Qualifier;
import org.springframework.jdbc.core.namedparam.NamedParameterJdbcTemplate;
import org.springframework.stereotype.Repository;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.LocalTime;
import java.util.List;
import java.util.Map;
import java.util.Optional;

@Repository
public class OlympusNutritionDao {

    private static final String ALIMENT = """
            f.id AS aliment_id, f.name AS nom, f.source AS source, f.barcode AS code_barres, f.kcal100g AS kcal,
            f.proteins100g AS proteines, f.carbs100g AS glucides, f.fats100g AS lipides
            """;

    private final NamedParameterJdbcTemplate jdbc;

    public OlympusNutritionDao(@Qualifier("olympusJdbcTemplate") NamedParameterJdbcTemplate jdbc) {
        this.jdbc = jdbc;
    }

    public Optional<Compte> compte(String pseudo) {
        return jdbc.query("""
                SELECT id, password_hash, gender, birth_date, height_cm, goal, activity_level, auto_calculate_targets,
                       manual_target_kcal, manual_target_proteins, manual_target_carbs, manual_target_fats
                FROM users WHERE lower(email) = lower(:pseudo)
                """, Map.of("pseudo", pseudo), (rs, i) -> new Compte(rs.getLong("id"), rs.getString("password_hash"),
                rs.getString("gender"), rs.getObject("birth_date", LocalDate.class), rs.getDouble("height_cm"),
                rs.getString("goal"), rs.getString("activity_level"), rs.getBoolean("auto_calculate_targets"),
                rs.getObject("manual_target_kcal", Double.class), rs.getObject("manual_target_proteins", Double.class),
                rs.getObject("manual_target_carbs", Double.class), rs.getObject("manual_target_fats", Double.class)))
                .stream().findFirst();
    }

    public List<Mesure> mesures(long compteId) {
        return jdbc.query("""
                SELECT recorded_date, max(weight_kg) AS poids, max(calorie_goal) AS objectif FROM user_metrics
                WHERE user_id = :id GROUP BY recorded_date ORDER BY recorded_date
                """, Map.of("id", compteId), (rs, i) -> new Mesure(rs.getObject("recorded_date", LocalDate.class),
                rs.getDouble("poids"), rs.getDouble("objectif")));
    }

    public List<Prise> prises(long compteId) {
        return jdbc.query("SELECT e.id AS entree_id, d.target_date, e.consumed_at, e.quantity_grams, e.unit, e.amount, "
                + "CAST(NULL AS bigint) AS ingredient_id, CAST(NULL AS varchar) AS repas, " + ALIMENT + """
                        FROM log_entries e JOIN daily_logs d ON d.id = e.daily_log_id
                        JOIN food_items f ON f.id = e.food_item_id
                        WHERE d.user_id = :id AND e.quantity_grams > 0
                        UNION ALL
                        SELECT e.id, d.target_date, e.consumed_at, i.quantity_grams, i.unit, i.amount, i.id, p.name,
                        """ + ALIMENT + """
                        FROM log_entries e JOIN daily_logs d ON d.id = e.daily_log_id
                        JOIN meal_presets p ON p.id = e.meal_preset_id
                        JOIN meal_ingredients i ON i.meal_preset_id = p.id
                        JOIN food_items f ON f.id = i.food_item_id
                        WHERE d.user_id = :id AND i.quantity_grams > 0
                        ORDER BY 2, 1
                        """, Map.of("id", compteId),
                (rs, i) -> new Prise(rs.getLong("entree_id"),
                        rs.getObject("ingredient_id", Long.class), rs.getObject("target_date", LocalDate.class),
                        rs.getObject("consumed_at", LocalDateTime.class), rs.getString("repas"),
                        new Quantite(rs.getDouble("quantity_grams"), rs.getString("unit"),
                                rs.getObject("amount", Double.class)),
                        aliment(rs)));
    }

    public List<Ingredient> ingredients(long compteId) {
        return jdbc.query(
                "SELECT p.id AS repas_id, p.name AS repas, i.quantity_grams, i.unit, i.amount, " + ALIMENT + """
                        FROM meal_presets p JOIN meal_ingredients i ON i.meal_preset_id = p.id
                        JOIN food_items f ON f.id = i.food_item_id
                        WHERE p.user_id = :id AND i.quantity_grams > 0 ORDER BY p.id, i.id
                        """, Map.of("id", compteId),
                (rs, i) -> new Ingredient(rs.getLong("repas_id"), rs.getString("repas"),
                        new Quantite(rs.getDouble("quantity_grams"), rs.getString("unit"),
                                rs.getObject("amount", Double.class)),
                        aliment(rs)));
    }

    public List<Prevu> prevus(long compteId) {
        return jdbc.query("SELECT e.id AS prevu_id, m.recurrence_type, m.weekdays_mask, e.day_of_week, e.planned_time, "
                + "e.quantity_grams, e.meal_preset_id, " + ALIMENT + """
                        FROM planned_meal_entries e JOIN meal_plans m ON m.id = e.meal_plan_id
                        LEFT JOIN food_items f ON f.id = e.food_item_id
                        WHERE m.user_id = :id AND m.active ORDER BY e.id
                        """, Map.of("id", compteId),
                (rs, i) -> new Prevu(rs.getLong("prevu_id"),
                        rs.getString("recurrence_type"), rs.getString("weekdays_mask"), rs.getString("day_of_week"),
                        rs.getObject("planned_time", LocalTime.class), rs.getObject("quantity_grams", Double.class),
                        rs.getObject("meal_preset_id", Long.class),
                        rs.getObject("aliment_id") == null ? null : aliment(rs)));
    }

    private AlimentOlympus aliment(ResultSet rs) throws SQLException {
        return new AlimentOlympus(rs.getLong("aliment_id"), rs.getString("nom"), rs.getString("source"),
                rs.getString("code_barres"), rs.getDouble("kcal"), rs.getDouble("proteines"), rs.getDouble("glucides"),
                rs.getDouble("lipides"));
    }

    public record Compte(long id, String empreinte, String genre, LocalDate naissance, double tailleCm, String but,
            String activite, boolean automatique, Double kcal, Double proteines, Double glucides, Double lipides) {
    }

    public record Mesure(LocalDate jour, double poids, double objectif) {
    }

    public record AlimentOlympus(long id, String nom, String source, String codeBarres, double kcal, double proteines,
            double glucides, double lipides) {
    }

    public record Quantite(double grammes, String unite, Double saisie) {
    }

    public record Prise(long entreeId, Long ingredientId, LocalDate jour, LocalDateTime heure, String repas,
            Quantite quantite, AlimentOlympus aliment) {
    }

    public record Ingredient(long repasId, String repas, Quantite quantite, AlimentOlympus aliment) {
    }

    public record Prevu(long id, String recurrence, String jours, String jour, LocalTime heure, Double grammes,
            Long repasId, AlimentOlympus aliment) {
    }
}
