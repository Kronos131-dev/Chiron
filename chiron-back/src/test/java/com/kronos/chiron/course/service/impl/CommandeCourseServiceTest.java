package com.kronos.chiron.course.service.impl;

import com.kronos.chiron.core.exceptions.ErrorFactory;
import com.kronos.chiron.core.ia.ModeleStructure;
import com.kronos.chiron.course.dto.CommandeVoixDto;
import com.kronos.chiron.course.service.impl.CommandeCourseServiceImpl.Reponse;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

class CommandeCourseServiceTest {

    private static final CommandeVoixDto INCONNU = new CommandeVoixDto("inconnu", null);

    private final ModeleStructure modele = mock(ModeleStructure.class);
    private final CommandeCourseServiceImpl service = new CommandeCourseServiceImpl(modele);

    @BeforeEach
    void setUp() {
        when(modele.configure()).thenReturn(true);
    }

    @Test
    void interpreter_speedOrPace_becomesMinutesPerKilometre() {
        repond(new Reponse("cible", "KMH", 12));
        assertThat(service.interpreter(7L, "tiens 12 à l'heure")).isEqualTo(new CommandeVoixDto("cible", 5.0));

        repond(new Reponse("cible", "MIN_PAR_KM", 5.5));
        assertThat(service.interpreter(7L, "tiens 5 30")).isEqualTo(new CommandeVoixDto("cible", 5.5));
    }

    @Test
    void interpreter_orderWithoutTarget_hasNone() {
        repond(new Reponse("moinsVite", "AUCUNE", 0));

        assertThat(service.interpreter(7L, "doucement")).isEqualTo(new CommandeVoixDto("moinsVite", null));
    }

    @Test
    void interpreter_modelUnavailable_isAnUnknownOrder() {
        when(modele.demander(any(), eq(Reponse.class))).thenThrow(ErrorFactory.serviceUnavailable("panne"));

        assertThat(service.interpreter(7L, "allure")).isEqualTo(INCONNU);
    }

    @Test
    void interpreter_noKey_neverCallsTheModel() {
        when(modele.configure()).thenReturn(false);

        assertThat(service.interpreter(7L, "allure")).isEqualTo(INCONNU);
        verify(modele, never()).demander(any(), any());
    }

    private void repond(Reponse reponse) {
        when(modele.demander(any(), eq(Reponse.class))).thenReturn(reponse);
    }
}
