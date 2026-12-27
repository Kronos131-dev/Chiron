package com.kronos.chiron.connexion;

import android.app.Activity;
import android.content.ActivityNotFoundException;
import android.content.Context;
import android.content.Intent;
import android.net.Uri;
import androidx.activity.result.ActivityResultLauncher;
import androidx.activity.result.contract.ActivityResultContracts;
import androidx.browser.auth.AuthTabIntent;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import com.kronos.chiron.MainActivity;

// WHY: dans un onglet ordinaire, Chrome refuse parfois de rouvrir l'application tant que personne n'a
// touché la page. L'onglet de connexion rend l'adresse de retour à l'application et se ferme seul. Un
// navigateur qui ne le connaît pas ouvre un onglet ordinaire, et le filtre d'intention reprend la main.
@CapacitorPlugin(name = "ChironConnexion")
public class ChironConnexionPlugin extends Plugin {

    private static final String SCHEMA = "chiron";

    private ActivityResultLauncher<Intent> onglet;

    @Override
    public void load() {
        onglet = getBridge()
            .registerForActivityResult(new ActivityResultContracts.StartActivityForResult(), (resultat) ->
                revenir(resultat.getResultCode(), resultat.getData())
            );
    }

    @PluginMethod
    public void ouvrir(PluginCall appel) {
        String adresse = appel.getString("url");
        if (adresse == null || !adresse.startsWith("https://")) {
            appel.reject("Adresse refusée");
            return;
        }
        try {
            new AuthTabIntent.Builder().build().launch(onglet, Uri.parse(adresse), SCHEMA);
            appel.resolve();
        } catch (ActivityNotFoundException e) {
            appel.reject("Aucun navigateur", e);
        }
    }

    private void revenir(int code, Intent donnees) {
        Intent retour = retourVers(getContext(), code, donnees == null ? null : donnees.getData());
        if (retour != null) getActivity().startActivity(retour);
    }

    // WHY: le retour repart comme une adresse ouverte de l'extérieur. La page l'écoute déjà, et
    // Capacitor la lui garde si Android a tué l'application pendant que Google était à l'écran.
    static Intent retourVers(Context contexte, int code, Uri adresse) {
        if (code != Activity.RESULT_OK || adresse == null || !SCHEMA.equals(adresse.getScheme())) return null;
        return new Intent(Intent.ACTION_VIEW, adresse, contexte, MainActivity.class);
    }
}
