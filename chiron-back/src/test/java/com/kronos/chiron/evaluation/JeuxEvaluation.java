package com.kronos.chiron.evaluation;

import com.kronos.chiron.seance.dto.ActionSeanceDto;
import com.kronos.chiron.seance.dto.ExerciceEnCoursDto;
import com.kronos.chiron.seance.dto.SeanceTelephoneDto;
import com.kronos.chiron.seance.model.TypeActionSeance;
import org.springframework.core.io.ClassPathResource;
import tools.jackson.core.type.TypeReference;
import tools.jackson.databind.DeserializationFeature;
import tools.jackson.databind.json.JsonMapper;

import java.io.IOException;
import java.io.UncheckedIOException;
import java.nio.charset.StandardCharsets;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.regex.Pattern;

/**
 * Les phrases sur lesquelles on compare les modèles. Une phrase mal comprise en vrai rejoint le jeu.
 */
final class JeuxEvaluation {

    private static final JsonMapper JSON = JsonMapper.builder()
            .enable(DeserializationFeature.FAIL_ON_UNKNOWN_PROPERTIES)
            .disable(DeserializationFeature.FAIL_ON_NULL_FOR_PRIMITIVES).build();

    /** Ce que l'outil est censé avoir écrit avant que l'athlète ne parle. */
    record Preparation(String outil, Map<String, Object> arguments) {

        String enJson() {
            return JSON.writeValueAsString(arguments);
        }
    }

    /**
     * @param puis      second message, après la réponse au premier ; le reste s'applique alors à lui
     * @param surTelephone séance ouverte dans l'application à ce moment-là
     * @param outils    outils qui doivent tous être appelés
     * @param unParmi   au moins un de ceux-là
     * @param ecritures outils d'écriture admis sans être obligatoires
     * @param carte     motifs à retrouver sur les cartes montrées à l'athlète
     * @param dit       motif attendu dans la réponse
     * @param tait      motif interdit dans la réponse
     */
    record CasCoach(String demande, String puis, String langue, List<Preparation> avant,
            SeanceTelephoneDto surTelephone, List<String> outils, List<String> unParmi, List<String> ecritures,
            List<String> carte, String dit, String tait) {

        CasCoach {
            avant = ouVide(avant);
            outils = ouVide(outils);
            unParmi = ouVide(unParmi);
            ecritures = ouVide(ecritures);
            carte = ouVide(carte);
        }

        boolean admet(String outil) {
            return outils.contains(outil) || unParmi.contains(outil) || ecritures.contains(outil);
        }
    }

    /** Seuls les champs donnés sont comparés. */
    record ActionAttendue(TypeActionSeance type, Integer cible, Integer avec, String lien, String nom, Integer serie,
            Integer nombre, Double poids, Integer reps, Boolean faite) {

        boolean convient(ActionSeanceDto rendue) {
            return type == rendue.type() && siDonne(cible, rendue.cible()) && siDonne(avec, rendue.avec())
                    && siDonne(lien, rendue.lien()) && siDonne(serie, rendue.serie())
                    && siDonne(nombre, rendue.nombre()) && siDonne(poids, rendue.poids())
                    && siDonne(reps, rendue.reps()) && siDonne(faite, rendue.faite())
                    && (nom == null || rendue.nom() != null && Pattern.compile(nom).matcher(rendue.nom()).find());
        }

        private static boolean siDonne(Object attendu, Object rendu) {
            return attendu == null || attendu.equals(rendu);
        }
    }

    /** @param repond vrai : réponse immédiate ; faux : le coach doit prendre le relais ; vide : les deux vont */
    record CasSeance(String phrase, String seance, String langue, boolean question, Boolean repond,
            Boolean dansLOrdre, List<ActionAttendue> actions) {
    }

    record SeanceAffichee(Integer courant, List<ExerciceEnCoursDto> exercices) {
    }

    record JeuSeance(Map<String, SeanceAffichee> seances, List<CasSeance> cas) {
    }

    /** @param marge part des calories attendues dont on accepte de s'écarter, un quart par défaut */
    record CasRepas(String texte, String langue, List<String> aliments, double kcal, Double marge, boolean vide) {

        CasRepas {
            marge = Objects.requireNonNullElse(marge, 0.25);
        }

        boolean plausible(double kcalRendues) {
            return Math.abs(kcalRendues - kcal) <= kcal * marge;
        }
    }

    private JeuxEvaluation() {
    }

    static List<CasCoach> coach() {
        return JSON.readValue(lire("coach.json"), new TypeReference<>() {
        });
    }

    static JeuSeance seance() {
        return JSON.readValue(lire("seance.json"), JeuSeance.class);
    }

    static List<CasRepas> repas() {
        return JSON.readValue(lire("repas.json"), new TypeReference<>() {
        });
    }

    static String carnetDe(Long athlete) {
        return lire("athlete.sql").replace(":athlete", athlete.toString());
    }

    private static String lire(String fichier) {
        try {
            return new ClassPathResource("evaluation/" + fichier).getContentAsString(StandardCharsets.UTF_8);
        } catch (IOException e) {
            throw new UncheckedIOException(e);
        }
    }

    private static <T> List<T> ouVide(List<T> liste) {
        return liste == null ? List.of() : liste;
    }
}
