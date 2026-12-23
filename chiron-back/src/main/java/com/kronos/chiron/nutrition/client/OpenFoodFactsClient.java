package com.kronos.chiron.nutrition.client;

import static com.kronos.chiron.core.exceptions.ErrorFactory.serviceUnavailable;

import com.kronos.chiron.nutrition.model.Aliment;
import com.kronos.chiron.nutrition.model.SourceAliment;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpHeaders;
import org.springframework.http.client.SimpleClientHttpRequestFactory;
import org.springframework.stereotype.Component;
import org.springframework.web.client.HttpClientErrorException;
import org.springframework.web.client.RestClient;
import org.springframework.web.client.RestClientException;
import tools.jackson.databind.JsonNode;
import java.time.Duration;
import java.util.ArrayList;
import java.util.List;
import java.util.Optional;

@Component
@Slf4j
public class OpenFoodFactsClient {

    private static final String CHAMPS = "code,product_name,product_name_fr,brands,nutriments,serving_quantity";
    private static final int NOMBRE_DE_RESULTATS = 20;

    private final RestClient fiches;
    private final RestClient recherche;

    public OpenFoodFactsClient(
            @Value("${openfoodfacts.fiches-url:https://world.openfoodfacts.org}") String fichesUrl,
            @Value("${openfoodfacts.recherche-url:https://search.openfoodfacts.org}") String rechercheUrl,
            @Value("${openfoodfacts.user-agent:JournalAlimentaire/2.0}") String userAgent) {
        SimpleClientHttpRequestFactory delais = new SimpleClientHttpRequestFactory();
        delais.setConnectTimeout(Duration.ofSeconds(4));
        delais.setReadTimeout(Duration.ofSeconds(8));
        RestClient.Builder commun = RestClient.builder().requestFactory(delais)
                .defaultHeader(HttpHeaders.USER_AGENT, userAgent);
        this.fiches = commun.clone().baseUrl(fichesUrl).build();
        this.recherche = commun.clone().baseUrl(rechercheUrl).build();
    }

    public Optional<Aliment> parCodeBarres(String code) {
        try {
            JsonNode corps = fiches.get()
                    .uri(u -> u.path("/api/v2/product/{code}.json").queryParam("fields", CHAMPS).build(code))
                    .retrieve().body(JsonNode.class);
            return corps == null ? Optional.empty() : lire(corps.path("product"));
        } catch (HttpClientErrorException.NotFound e) {
            return Optional.empty();
        } catch (RestClientException e) {
            throw injoignable(e);
        }
    }

    public List<Aliment> parNom(String q) {
        try {
            JsonNode corps = recherche.get()
                    .uri(u -> u.path("/search").queryParam("q", "{q}").queryParam("langs", "fr")
                            .queryParam("page_size", NOMBRE_DE_RESULTATS).queryParam("fields", CHAMPS).build(q))
                    .retrieve().body(JsonNode.class);
            List<Aliment> aliments = new ArrayList<>();
            if (corps != null) corps.path("hits").forEach(produit -> lire(produit).ifPresent(aliments::add));
            return aliments;
        } catch (RestClientException e) {
            throw injoignable(e);
        }
    }

    private RuntimeException injoignable(RestClientException e) {
        log.warn("OPEN_FOOD_FACTS_INJOIGNABLE : {}", e.getMessage());
        return serviceUnavailable("Open Food Facts ne répond pas", e);
    }

    // WHY: beaucoup de fiches sont incomplètes. Sans l'énergie et les trois macronutriments, un
    // produit compterait pour 0 dans la journée ; mieux vaut ne pas le proposer.
    private Optional<Aliment> lire(JsonNode produit) {
        JsonNode n = produit.path("nutriments");
        Double kcal = nombre(n, "energy-kcal_100g");
        Double proteines = nombre(n, "proteins_100g");
        Double glucides = nombre(n, "carbohydrates_100g");
        Double lipides = nombre(n, "fat_100g");
        String nom = nom(produit);
        String code = produit.path("code").asString("");
        if (nom.isBlank() || code.isBlank() || kcal == null || proteines == null || glucides == null
                || lipides == null) {
            return Optional.empty();
        }
        return Optional.of(Aliment.builder().source(SourceAliment.OPEN_FOOD_FACTS).codeExterne(code).nom(nom)
                .kcal(kcal).proteines(proteines).glucides(glucides).lipides(lipides)
                .fibres(nombre(n, "fiber_100g")).sucres(nombre(n, "sugars_100g"))
                .satures(nombre(n, "saturated-fat_100g")).sel(nombre(n, "salt_100g"))
                .portionG(nombre(produit, "serving_quantity")).build());
    }

    private String nom(JsonNode produit) {
        String francais = produit.path("product_name_fr").asString("");
        String nom = francais.isBlank() ? produit.path("product_name").asString("") : francais;
        JsonNode marques = produit.path("brands");
        String marque = (marques.isArray() ? marques.path(0).asString("") : marques.asString("")).split(",")[0].trim();
        if (nom.isBlank() || marque.isBlank() || nom.toLowerCase().contains(marque.toLowerCase())) return nom.trim();
        return nom.trim() + ", " + marque;
    }

    private Double nombre(JsonNode noeud, String champ) {
        JsonNode valeur = noeud.path(champ);
        if (valeur.isNumber()) return valeur.asDouble();
        if (!valeur.isString()) return null;
        try {
            return Double.valueOf(valeur.asString().replace(',', '.'));
        } catch (NumberFormatException e) {
            return null;
        }
    }
}
