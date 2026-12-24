package com.kronos.chiron.mcp.persistence;

import com.kronos.chiron.mcp.dto.AutorisationRequest;
import com.kronos.chiron.mcp.dto.ClientInscritDto;
import com.kronos.chiron.mcp.dto.CompteOuvert;
import com.kronos.chiron.mcp.dto.EchangeRequest;
import com.kronos.chiron.mcp.dto.InscriptionClientRequest;
import com.kronos.chiron.mcp.dto.JetonsDto;
import com.kronos.chiron.mcp.service.impl.AccesMcpServiceImpl;
import com.kronos.chiron.utilisateur.model.Utilisateur;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.data.jpa.test.autoconfigure.DataJpaTest;
import org.springframework.boot.jpa.test.autoconfigure.TestEntityManager;
import org.springframework.context.annotation.Import;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.context.TestPropertySource;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.web.util.UriComponentsBuilder;

import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.time.ZoneOffset;
import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.Mockito.when;

@DataJpaTest
@ActiveProfiles("test")
@TestPropertySource(properties = "chiron.frontend-url=https://chiron.test/")
@Import(AccesMcpServiceImpl.class)
class AccesMcpPersistenceTest {

    private static final String RETOUR = "https://assistant.test/retour";
    private static final String RETOUR_DE_GOOGLE = "https://oauth-redirect.googleusercontent.com/r/chiron";
    private static final String VERIFICATEUR = "dBjftJeZ4CVP-mB92K27uhbUJU1p1r_wW1gFWFOEjXk";
    private static final String DEFI = "E9Melhoa2OwvFrEMTJguCHaoeK1t8URWbuGJSstw-cM";
    private static final Instant MAINTENANT = Instant.parse("2026-12-23T10:00:00Z");

    @Autowired
    private TestEntityManager em;
    @Autowired
    private AccesMcpServiceImpl acces;
    @MockitoBean
    private Clock clock;

    private Long athlete;
    private ClientInscritDto client;

    @BeforeEach
    void setUp() {
        ilEst(MAINTENANT);
        athlete = em.persistAndFlush(Utilisateur.builder().username("athlete").email("a@b.c").password("x").build())
                .getId();
        client = acces.inscrire(new InscriptionClientRequest("Gemini", List.of(RETOUR), "none"));
    }

    @Test
    void echanger_validCode_opensTheAccountOfTheAuthorisingUser() {
        JetonsDto jetons = echanger(autoriser(), VERIFICATEUR);

        assertThat(jetons.erreur()).isNull();
        assertThat(acces.ouvrir(jetons.acces())).contains(new CompteOuvert(athlete, false));
        assertThat(acces.lister("athlete")).singleElement()
                .satisfies(a -> assertThat(a.nom()).isEqualTo("Gemini"));
    }

    @Test
    void echanger_codeUsedTwice_isRefused() {
        String code = autoriser();
        echanger(code, VERIFICATEUR);

        assertThat(echanger(code, VERIFICATEUR).erreur()).isEqualTo("invalid_grant");
    }

    @Test
    void echanger_wrongVerifier_isRefusedAndBurnsTheCode() {
        String code = autoriser();

        assertThat(echanger(code, "autre-verificateur").erreur()).isEqualTo("invalid_grant");
        assertThat(echanger(code, VERIFICATEUR).erreur()).isEqualTo("invalid_grant");
    }

    @Test
    void echanger_expiredCode_isRefused() {
        String code = autoriser();
        ilEst(MAINTENANT.plus(Duration.ofMinutes(6)));

        assertThat(echanger(code, VERIFICATEUR).erreur()).isEqualTo("invalid_grant");
    }

    @Test
    void echanger_refreshToken_changesAtEachUse() {
        JetonsDto premiers = echanger(autoriser(), VERIFICATEUR);
        ilEst(MAINTENANT.plus(Duration.ofHours(2)));
        assertThat(acces.ouvrir(premiers.acces())).isEmpty();

        JetonsDto suivants = renouveler(premiers);

        assertThat(suivants.renouvellement()).isNotEqualTo(premiers.renouvellement());
        assertThat(acces.ouvrir(suivants.acces())).contains(new CompteOuvert(athlete, false));
        assertThat(renouveler(suivants).erreur()).isNull();
    }

    @Test
    void echanger_refreshAnswerLost_handsOutTheSamePairAgain() {
        JetonsDto premiers = echanger(autoriser(), VERIFICATEUR);
        JetonsDto perdus = renouveler(premiers);
        ilEst(MAINTENANT.plus(Duration.ofMinutes(5)));

        JetonsDto repris = renouveler(premiers);

        assertThat(repris.acces()).isEqualTo(perdus.acces());
        assertThat(repris.renouvellement()).isEqualTo(perdus.renouvellement());
        assertThat(acces.ouvrir(repris.acces())).isPresent();
    }

    @Test
    void echanger_oldRefreshTokenReplayedLater_cutsTheAccessOff() {
        JetonsDto voles = echanger(autoriser(), VERIFICATEUR);
        JetonsDto legitimes = renouveler(voles);
        ilEst(MAINTENANT.plus(Duration.ofHours(3)));

        assertThat(renouveler(voles).erreur()).isEqualTo("invalid_grant");
        assertThat(renouveler(legitimes).erreur()).isEqualTo("invalid_grant");
        assertThat(acces.lister("athlete")).isEmpty();
    }

    @Test
    void echanger_googleClient_keepsItsRefreshToken() {
        client = acces.inscrire(new InscriptionClientRequest("Gemini", List.of(RETOUR_DE_GOOGLE), "none"));
        JetonsDto premiers = echanger(autoriser(RETOUR_DE_GOOGLE, false), VERIFICATEUR, RETOUR_DE_GOOGLE);
        ilEst(MAINTENANT.plus(Duration.ofHours(2)));

        JetonsDto suivants = renouveler(premiers);

        assertThat(suivants.renouvellement()).isEqualTo(premiers.renouvellement());
        assertThat(acces.ouvrir(suivants.acces())).isPresent();
    }

    @Test
    void echanger_readOnlyChoice_followsTheTokenAndShowsInTheList() {
        JetonsDto jetons = echanger(autoriser(RETOUR, true), VERIFICATEUR);

        assertThat(jetons.portee()).isEqualTo("chiron:lecture");
        assertThat(acces.ouvrir(renouveler(jetons).acces())).contains(new CompteOuvert(athlete, true));
        assertThat(acces.lister("athlete")).singleElement().satisfies(a -> assertThat(a.lectureSeule()).isTrue());
    }

    @Test
    void echanger_clientWithASecret_mustProveIt() {
        client = acces.inscrire(new InscriptionClientRequest("Autre", List.of(RETOUR), null));

        assertThat(echanger(autoriser(), VERIFICATEUR).erreur()).isEqualTo("invalid_client");
    }

    @Test
    void supprimer_cutsTheAssistantOffAtOnce() {
        JetonsDto jetons = echanger(autoriser(), VERIFICATEUR);

        acces.supprimer("athlete", acces.lister("athlete").getFirst().id());

        assertThat(acces.ouvrir(jetons.acces())).isEmpty();
    }

    @Test
    void repondre_undeclaredRedirection_neverReceivesACode() {
        assertThatThrownBy(() -> acces.repondre("athlete",
                new AutorisationRequest(client.id(), "https://pirate.test/", DEFI, "S256", "e", true, null)))
                .hasMessageContaining("400");
    }

    @Test
    void repondre_refusal_carriesNoCode() {
        String url = acces.repondre("athlete",
                new AutorisationRequest(client.id(), RETOUR, DEFI, "S256", "a&b=c", false, null)).url();

        assertThat(url).startsWith(RETOUR).contains("error=access_denied", "state=a%26b%3Dc")
                .doesNotContain("code=");
    }

    @Test
    void inscrire_plainHttpAddress_isRefused() {
        assertThatThrownBy(() -> acces.inscrire(
                new InscriptionClientRequest("X", List.of("http://exemple.test/retour"), "none")))
                .hasMessageContaining("400");
    }

    private String autoriser() {
        return autoriser(RETOUR, false);
    }

    private String autoriser(String retour, boolean lectureSeule) {
        String url = acces.repondre("athlete",
                new AutorisationRequest(client.id(), retour, DEFI, "S256", "etat", true, lectureSeule)).url();
        return UriComponentsBuilder.fromUriString(url).build().getQueryParams().getFirst("code");
    }

    private JetonsDto echanger(String code, String verificateur) {
        return echanger(code, verificateur, RETOUR);
    }

    private JetonsDto echanger(String code, String verificateur, String retour) {
        return acces.echanger(new EchangeRequest("authorization_code", code, retour, verificateur, null, client.id(),
                null));
    }

    private JetonsDto renouveler(JetonsDto jetons) {
        return acces.echanger(new EchangeRequest("refresh_token", null, null, null, jetons.renouvellement(),
                client.id(), null));
    }

    private void ilEst(Instant instant) {
        when(clock.instant()).thenReturn(instant);
        when(clock.getZone()).thenReturn(ZoneOffset.UTC);
    }
}
