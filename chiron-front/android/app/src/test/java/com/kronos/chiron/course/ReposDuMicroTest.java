package com.kronos.chiron.course;

import static org.junit.Assert.assertFalse;
import static org.junit.Assert.assertTrue;

import org.junit.Test;

public class ReposDuMicroTest {

    private static final long DEPART = 1_000_000L;
    private static final long FIN_DE_L_ECOUTE = DEPART + ReposDuMicro.ECOUTE_EN_PAUSE_MS;

    private final ReposDuMicro repos = new ReposDuMicro();

    @Test
    public void le_micro_reste_ouvert_tant_que_la_course_continue() {
        assertFalse(repos.doitSeCoucher(FIN_DE_L_ECOUTE));
    }

    @Test
    public void une_pause_courte_laisse_reprendre_a_la_voix() {
        repos.entrerEnPause(DEPART);

        assertFalse(repos.doitSeCoucher(FIN_DE_L_ECOUTE - 1));
    }

    @Test
    public void une_longue_pause_couche_le_micro_une_seule_fois() {
        repos.entrerEnPause(DEPART);
        assertTrue(repos.doitSeCoucher(FIN_DE_L_ECOUTE));

        repos.seCoucher();

        assertTrue(repos.estCouche());
        assertFalse(repos.doitSeCoucher(FIN_DE_L_ECOUTE + 1));
    }

    @Test
    public void la_reprise_releve_le_micro_et_la_pause_suivante_repart_de_zero() {
        repos.entrerEnPause(DEPART);
        repos.seCoucher();

        repos.seLever();

        assertFalse(repos.estCouche());
        assertFalse(repos.doitSeCoucher(FIN_DE_L_ECOUTE));
        repos.entrerEnPause(FIN_DE_L_ECOUTE);
        assertFalse(repos.doitSeCoucher(FIN_DE_L_ECOUTE + 1));
    }
}
