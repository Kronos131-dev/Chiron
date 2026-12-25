package com.kronos.chiron.coquille;

import static org.junit.Assert.assertEquals;
import static org.junit.Assert.assertNull;
import static org.robolectric.Shadows.shadowOf;

import android.app.ActivityManager;
import android.app.ActivityManager.RunningAppProcessInfo;
import android.app.Application;
import android.app.ApplicationExitInfo;
import org.junit.Before;
import org.junit.Test;
import org.junit.runner.RunWith;
import org.robolectric.RobolectricTestRunner;
import org.robolectric.RuntimeEnvironment;
import org.robolectric.annotation.Config;
import org.robolectric.shadows.ShadowActivityManager;

@RunWith(RobolectricTestRunner.class)
@Config(sdk = 34, application = Application.class, manifest = Config.NONE)
public class BoiteNoireTest {

    private Application application;

    @Before
    public void preparer() {
        application = RuntimeEnvironment.getApplication();
    }

    @Test
    public void un_plantage_note_se_relit_puis_s_oublie() {
        BoiteNoire.noter(application, BoiteNoire.CRASH, "SecurityException");

        BoiteNoire.Arret arret = BoiteNoire.dernierArret(application);
        assertEquals(BoiteNoire.CRASH, arret.raison());
        assertEquals("SecurityException", arret.detail());

        BoiteNoire.oublier(application);
        assertNull(BoiteNoire.dernierArret(application));
    }

    @Test
    public void une_fermeture_faute_de_memoire_ne_compte_que_sous_les_yeux_de_l_athlete() {
        fermer(ApplicationExitInfo.REASON_LOW_MEMORY, RunningAppProcessInfo.IMPORTANCE_CACHED);
        assertNull(BoiteNoire.dernierArret(application));

        fermer(ApplicationExitInfo.REASON_LOW_MEMORY, RunningAppProcessInfo.IMPORTANCE_FOREGROUND);
        assertEquals(BoiteNoire.MEMOIRE, BoiteNoire.dernierArret(application).raison());
    }

    @Test
    public void une_fermeture_voulue_n_est_pas_un_plantage() {
        fermer(ApplicationExitInfo.REASON_USER_REQUESTED, RunningAppProcessInfo.IMPORTANCE_FOREGROUND);

        assertNull(BoiteNoire.dernierArret(application));
    }

    private void fermer(int raison, int importance) {
        ActivityManager gestionnaire = application.getSystemService(ActivityManager.class);
        shadowOf(gestionnaire).addApplicationExitInfo(
            ShadowActivityManager.ApplicationExitInfoBuilder.newBuilder()
                .setReason(raison)
                .setImportance(importance)
                .setTimestamp(System.currentTimeMillis())
                .build()
        );
    }
}
