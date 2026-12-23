package com.kronos.chiron.nutrition.client;

import com.kronos.chiron.nutrition.model.Aliment;
import com.sun.net.httpserver.HttpServer;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

import java.io.IOException;
import java.net.InetAddress;
import java.net.InetSocketAddress;
import java.nio.charset.StandardCharsets;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

class OpenFoodFactsClientTest {

    private static final String COMPLET = """
            {"product":{"code":"3017620422003","product_name_fr":"Pâte à tartiner","brands":"Nutella,Ferrero",
            "serving_quantity":"15","nutriments":{"energy-kcal_100g":539,"proteins_100g":"6,3",
            "carbohydrates_100g":57.5,"fat_100g":30.9}}}""";

    private HttpServer serveur;
    private OpenFoodFactsClient client;
    private int statut = 200;
    private String corps = COMPLET;

    @BeforeEach
    void setUp() throws IOException {
        serveur = HttpServer.create(new InetSocketAddress(InetAddress.getLoopbackAddress(), 0), 0);
        serveur.createContext("/", echange -> {
            byte[] octets = corps.getBytes(StandardCharsets.UTF_8);
            echange.getResponseHeaders().add("Content-Type", "application/json");
            echange.sendResponseHeaders(statut, octets.length);
            echange.getResponseBody().write(octets);
            echange.close();
        });
        serveur.start();
        String adresse = "http://localhost:" + serveur.getAddress().getPort();
        client = new OpenFoodFactsClient(adresse, adresse, "Essai/1.0");
    }

    @AfterEach
    void tearDown() {
        serveur.stop(0);
    }

    @Test
    void parCodeBarres_completeProduct_readsNumbersWrittenAsText() {
        Aliment aliment = client.parCodeBarres("3017620422003").orElseThrow();

        assertThat(aliment.getNom()).isEqualTo("Pâte à tartiner, Nutella");
        assertThat(aliment.getProteines()).isEqualTo(6.3);
        assertThat(aliment.getPortionG()).isEqualTo(15);
    }

    @Test
    void parCodeBarres_withoutEnergy_isNotOffered() {
        corps = COMPLET.replace("energy-kcal_100g", "autre");

        assertThat(client.parCodeBarres("3017620422003")).isEmpty();
    }

    @Test
    void parCodeBarres_unknownCode_isEmpty() {
        statut = 404;

        assertThat(client.parCodeBarres("3017620422003")).isEmpty();
    }

    @Test
    void parCodeBarres_serviceDown_isReportedAsUnavailable() {
        statut = 500;

        assertThatThrownBy(() -> client.parCodeBarres("3017620422003"))
                .hasMessageContaining("Open Food Facts");
    }
}
