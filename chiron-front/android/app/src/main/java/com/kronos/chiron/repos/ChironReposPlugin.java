package com.kronos.chiron.repos;

import android.Manifest;
import android.os.Build;
import com.getcapacitor.JSObject;
import com.getcapacitor.PermissionState;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import com.getcapacitor.annotation.Permission;
import com.getcapacitor.annotation.PermissionCallback;

@CapacitorPlugin(
    name = "ChironRepos",
    permissions = {
        @Permission(
            alias = ChironReposPlugin.NOTIFICATIONS,
            strings = { Manifest.permission.POST_NOTIFICATIONS }
        )
    }
)
public class ChironReposPlugin extends Plugin {

    static final String NOTIFICATIONS = "notifications";

    private static volatile ChironReposPlugin ouvert;
    private static volatile boolean aLEcran;

    private MinuteurRepos minuteur;

    static boolean aLEcran() {
        return aLEcran;
    }

    static void signaler() {
        ChironReposPlugin plugin = ouvert;
        if (plugin != null) plugin.notifyListeners("change", plugin.etatActuel());
    }

    @Override
    public void load() {
        minuteur = new MinuteurRepos(getContext());
        ouvert = this;
    }

    @Override
    protected void handleOnDestroy() {
        ouvert = null;
        aLEcran = false;
    }

    // WHY: l'application affichée montre déjà son propre compte à rebours. La notification ne sert
    // qu'à partir du moment où on ne la voit plus.
    @Override
    protected void handleOnResume() {
        aLEcran = true;
        minuteur.cacherLeDecompte();
        minuteur.oublierLaFin();
        signaler();
    }

    @Override
    protected void handleOnPause() {
        aLEcran = false;
        minuteur.montrerLeDecompte();
    }

    // WHY: Capacitor relance toute exception d'un plugin sur son propre fil, ce qui ferme l'application.
    // Un minuteur que le téléphone refuse ne doit pas emporter la séance : la page garde le sien.
    @PluginMethod
    public void demarrer(PluginCall appel) {
        try {
            lancerLeRepos(appel);
        } catch (RuntimeException refus) {
            appel.reject("Minuteur natif refusé", refus);
        }
    }

    private void lancerLeRepos(PluginCall appel) {
        minuteur.retenirLesTextes(
            new MinuteurRepos.Textes(
                appel.getString("titre", ""),
                appel.getString("suite", ""),
                appel.getString("fini", ""),
                appel.getString("plus", ""),
                appel.getString("passer", "")
            )
        );
        minuteur.demarrer(appel.getData().optLong("fin"), appel.getInt("duree", 0));
        if (jamaisDemandee()) requestPermissionForAlias(NOTIFICATIONS, appel, "permissionRendue");
        else appel.resolve();
    }

    @PluginMethod
    public void arreter(PluginCall appel) {
        minuteur.arreter();
        appel.resolve();
    }

    @PluginMethod
    public void etat(PluginCall appel) {
        appel.resolve(etatActuel());
    }

    @PermissionCallback
    private void permissionRendue(PluginCall appel) {
        appel.resolve();
    }

    private boolean jamaisDemandee() {
        return (
            Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU &&
            getPermissionState(NOTIFICATIONS) == PermissionState.PROMPT
        );
    }

    private JSObject etatActuel() {
        JSObject etat = new JSObject();
        etat.put("fin", minuteur.fin());
        etat.put("duree", minuteur.duree());
        return etat;
    }
}
