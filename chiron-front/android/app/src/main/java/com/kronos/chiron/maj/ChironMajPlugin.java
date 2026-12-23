package com.kronos.chiron.maj;

import android.content.Intent;
import android.net.Uri;
import android.os.Build;
import android.provider.Settings;
import androidx.activity.result.ActivityResult;
import androidx.core.content.FileProvider;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.ActivityCallback;
import com.getcapacitor.annotation.CapacitorPlugin;
import java.io.File;
import java.io.FileOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.io.OutputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.security.GeneralSecurityException;
import java.security.MessageDigest;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;

// WHY: l'APK vit hors du Play Store. Sans ce plugin, mettre à jour demande de passer par le
// navigateur, de retrouver le fichier et de l'ouvrir. Android garde le dernier mot : il demande
// toujours confirmation, et refuse un APK qui ne porte pas la signature de l'application installée.
@CapacitorPlugin(name = "ChironMaj")
public class ChironMajPlugin extends Plugin {

    private static final String TYPE_APK = "application/vnd.android.package-archive";
    private static final int CONNEXION_MS = 15_000;
    private static final int LECTURE_MS = 30_000;
    private static final int TAMPON = 64 * 1024;

    private final ExecutorService telechargements = Executors.newSingleThreadExecutor();
    private boolean auPremierPlan = true;
    private PluginCall enAttente;

    @PluginMethod
    public void installer(PluginCall appel) {
        if (!SourceApk.estConnue(appel.getString("url"))) {
            appel.reject("Source inconnue", "TELECHARGEMENT");
            return;
        }
        if (peutInstaller()) {
            telecharger(appel);
            return;
        }
        Intent reglage = new Intent(
            Settings.ACTION_MANAGE_UNKNOWN_APP_SOURCES,
            Uri.parse("package:" + getContext().getPackageName())
        );
        startActivityForResult(appel, reglage, "autorisationRendue");
    }

    @ActivityCallback
    private void autorisationRendue(PluginCall appel, ActivityResult resultat) {
        if (appel == null) return;
        if (peutInstaller()) telecharger(appel);
        else appel.reject("Installation non autorisée", "AUTORISATION");
    }

    @Override
    protected void handleOnPause() {
        auPremierPlan = false;
    }

    @Override
    protected void handleOnResume() {
        auPremierPlan = true;
        if (enAttente == null) return;
        PluginCall appel = enAttente;
        enAttente = null;
        ouvrirLInstallateur(appel);
    }

    @Override
    protected void handleOnDestroy() {
        telechargements.shutdownNow();
    }

    private boolean peutInstaller() {
        return (
            Build.VERSION.SDK_INT < Build.VERSION_CODES.O ||
            getContext().getPackageManager().canRequestPackageInstalls()
        );
    }

    private void telecharger(PluginCall appel) {
        telechargements.execute(() -> {
            try {
                byte[] empreinte = copier(appel.getString("url"));
                if (!SourceApk.correspond(appel.getString("empreinte"), empreinte)) {
                    apk().delete();
                    appel.reject("Fichier altéré", "TELECHARGEMENT");
                    return;
                }
                getActivity().runOnUiThread(() -> proposerLInstallation(appel));
            } catch (IOException | GeneralSecurityException e) {
                apk().delete();
                appel.reject("Téléchargement interrompu", "TELECHARGEMENT", e);
            }
        });
    }

    // WHY: depuis Android 10, une application en arrière-plan ne peut pas ouvrir d'écran. Si le
    // téléchargement finit pendant que l'athlète est ailleurs, l'installation attend son retour.
    private void proposerLInstallation(PluginCall appel) {
        if (auPremierPlan) ouvrirLInstallateur(appel);
        else enAttente = appel;
    }

    private void ouvrirLInstallateur(PluginCall appel) {
        try {
            Uri adresse = FileProvider.getUriForFile(
                getContext(),
                getContext().getPackageName() + ".fileprovider",
                apk()
            );
            Intent installation = new Intent(Intent.ACTION_VIEW);
            installation.setDataAndType(adresse, TYPE_APK);
            installation.addFlags(
                Intent.FLAG_GRANT_READ_URI_PERMISSION | Intent.FLAG_ACTIVITY_NEW_TASK
            );
            getContext().startActivity(installation);
            appel.resolve();
        } catch (RuntimeException e) {
            appel.reject("Installateur indisponible", "INSTALLATION", e);
        }
    }

    private byte[] copier(String url) throws IOException, GeneralSecurityException {
        MessageDigest empreinte = MessageDigest.getInstance("SHA-256");
        HttpURLConnection connexion = (HttpURLConnection) new URL(url).openConnection();
        connexion.setConnectTimeout(CONNEXION_MS);
        connexion.setReadTimeout(LECTURE_MS);
        try {
            if (connexion.getResponseCode() != HttpURLConnection.HTTP_OK) {
                throw new IOException("HTTP " + connexion.getResponseCode());
            }
            long total = connexion.getContentLengthLong();
            try (
                InputStream entree = connexion.getInputStream();
                OutputStream sortie = new FileOutputStream(apk())
            ) {
                byte[] tampon = new byte[TAMPON];
                long recus = 0;
                int dernierePart = -1;
                for (int lus = entree.read(tampon); lus >= 0; lus = entree.read(tampon)) {
                    sortie.write(tampon, 0, lus);
                    empreinte.update(tampon, 0, lus);
                    recus += lus;
                    int part = total > 0 ? (int) ((recus * 100) / total) : 0;
                    if (part != dernierePart) {
                        dernierePart = part;
                        notifyListeners("progression", new JSObject().put("part", part));
                    }
                }
            }
        } finally {
            connexion.disconnect();
        }
        return empreinte.digest();
    }

    private File apk() {
        return new File(getContext().getCacheDir(), "chiron.apk");
    }
}
