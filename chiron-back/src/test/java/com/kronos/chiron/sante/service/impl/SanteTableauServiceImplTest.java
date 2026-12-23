package com.kronos.chiron.sante.service.impl;

import com.kronos.chiron.sante.dto.SanteCarteDto;
import com.kronos.chiron.sante.dto.SantePreparationJourDto;
import com.kronos.chiron.sante.model.SanteCarte;
import com.kronos.chiron.sante.persistence.SanteCarteRepository;
import com.kronos.chiron.sante.service.PreparationService;
import com.kronos.chiron.utilisateur.model.Utilisateur;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.Captor;
import org.mockito.InOrder;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.web.ErrorResponseException;

import java.time.Clock;
import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneId;
import java.util.Collections;
import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.inOrder;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class SanteTableauServiceImplTest {

    private static final LocalDate AUJOURDHUI = LocalDate.of(2026, 12, 23);

    @Mock
    private SanteCarteRepository santeCarteRepository;
    @Mock
    private PreparationService preparationService;
    @Captor
    private ArgumentCaptor<List<SanteCarte>> cartes;

    private final Utilisateur user = Utilisateur.builder().id(1L).username("athlete").build();
    private SanteTableauServiceImpl service;

    @BeforeEach
    void setUp() {
        Clock clock = Clock.fixed(Instant.parse("2026-12-23T10:00:00Z"), ZoneId.of("Europe/Paris"));
        service = new SanteTableauServiceImpl(santeCarteRepository, preparationService, clock);
    }

    @Test
    void enregistrerDisposition_validCards_replacesPreviousOnesInOrder() {
        service.enregistrerDisposition(user,
                List.of(new SanteCarteDto("vfc", true, true), new SanteCarteDto("pas", false, false)));

        InOrder ordre = inOrder(santeCarteRepository);
        ordre.verify(santeCarteRepository).effacerTout(user);
        ordre.verify(santeCarteRepository).saveAll(cartes.capture());
        assertThat(cartes.getValue()).extracting(SanteCarte::getCle).containsExactly("vfc", "pas");
        assertThat(cartes.getValue()).extracting(SanteCarte::getRang).containsExactly(0, 1);
        assertThat(cartes.getValue()).extracting(SanteCarte::isVisible).containsExactly(true, false);
    }

    @Test
    void enregistrerDisposition_duplicateCard_isRejected() {
        SanteCarteDto pas = new SanteCarteDto("pas", false, true);

        assertThatThrownBy(() -> service.enregistrerDisposition(user, List.of(pas, pas)))
                .isInstanceOf(ErrorResponseException.class);
        verifyNoInteractions(santeCarteRepository);
    }

    @Test
    void enregistrerDisposition_invalidKey_isRejected() {
        assertThatThrownBy(() -> service.enregistrerDisposition(user,
                List.of(new SanteCarteDto("<script>", false, true)))).isInstanceOf(ErrorResponseException.class);
        assertThatThrownBy(() -> service.enregistrerDisposition(user, Collections.singletonList(null)))
                .isInstanceOf(ErrorResponseException.class);
        verifyNoInteractions(santeCarteRepository);
    }

    @Test
    void getPreparations_dayWithoutScore_isLeftOut() {
        when(preparationService.calculer(eq(user), any())).thenReturn(null);
        when(preparationService.calculer(user, AUJOURDHUI)).thenReturn(74);

        assertThat(service.getPreparations(user, 3))
                .containsExactly(new SantePreparationJourDto(AUJOURDHUI, 74));
    }
}
