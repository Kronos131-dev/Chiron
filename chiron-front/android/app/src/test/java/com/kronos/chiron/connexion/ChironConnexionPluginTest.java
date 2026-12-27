package com.kronos.chiron.connexion;

import static org.junit.Assert.assertEquals;
import static org.junit.Assert.assertNull;

import android.app.Activity;
import android.content.Context;
import android.content.Intent;
import android.net.Uri;
import com.kronos.chiron.MainActivity;
import org.junit.Test;
import org.junit.runner.RunWith;
import org.robolectric.RobolectricTestRunner;
import org.robolectric.RuntimeEnvironment;

@RunWith(RobolectricTestRunner.class)
public class ChironConnexionPluginTest {

    private final Context contexte = RuntimeEnvironment.getApplication();
    private final Uri retourGoogle = Uri.parse("chiron://connexion-google?code=abc");

    @Test
    public void leRetourDeGoogleRouvreLApplication() {
        Intent retour = ChironConnexionPlugin.retourVers(contexte, Activity.RESULT_OK, retourGoogle);

        assertEquals(Intent.ACTION_VIEW, retour.getAction());
        assertEquals(retourGoogle, retour.getData());
        assertEquals(MainActivity.class.getName(), retour.getComponent().getClassName());
    }

    @Test
    public void unOngletFermeNeRouvreRien() {
        assertNull(ChironConnexionPlugin.retourVers(contexte, Activity.RESULT_CANCELED, null));
    }

    @Test
    public void uneAdresseEtrangereNeRouvreRien() {
        Uri ailleurs = Uri.parse("https://exemple.test/retour");

        assertNull(ChironConnexionPlugin.retourVers(contexte, Activity.RESULT_OK, ailleurs));
    }
}
