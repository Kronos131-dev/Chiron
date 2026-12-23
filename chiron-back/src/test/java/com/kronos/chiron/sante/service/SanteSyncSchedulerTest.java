package com.kronos.chiron.sante.service;

import com.kronos.chiron.utilisateur.model.Utilisateur;
import com.kronos.chiron.utilisateur.persistence.UtilisateurRepository;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.util.List;

import static org.mockito.Mockito.doThrow;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class SanteSyncSchedulerTest {

    @Mock
    private SanteSyncService santeSyncService;
    @Mock
    private ActiviteFusionService activiteFusionService;
    @Mock
    private UtilisateurRepository utilisateurRepository;
    @InjectMocks
    private SanteSyncScheduler scheduler;

    @Test
    void releverMontres_oneAccountFails_othersAreStillSynced() {
        Utilisateur persee = Utilisateur.builder().username("persee").build();
        when(utilisateurRepository.findByFitbitRefreshTokenEncryptedIsNotNull()).thenReturn(List.of(
                Utilisateur.builder().username("danae").build(), persee));
        doThrow(new IllegalStateException("quota")).when(santeSyncService).releverMontre("danae");

        scheduler.releverMontres();

        verify(santeSyncService).releverMontre("persee");
        verify(activiteFusionService).fusionnerFenetre(persee, 7);
    }
}
