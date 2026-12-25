package com.kronos.chiron.coquille;

import android.app.ActivityManager;
import android.app.ActivityManager.RunningAppProcessInfo;
import android.app.ApplicationExitInfo;
import android.content.Context;
import android.content.SharedPreferences;
import android.os.Build;
import android.util.Log;
import androidx.annotation.RequiresApi;

// WHY: un crash sur le téléphone d'un athlète ne laisse aucune trace qu'on puisse lire. L'application
// note elle-même ce qui vient de la fermer, et le montre au lancement suivant.
public final class BoiteNoire {

    public record Arret(String raison, long moment, String detail) {}

    static final String CRASH = "crash";
    static final String NATIF = "natif";
    static final String MEMOIRE = "memoire";
    static final String BLOCAGE = "blocage";
    static final String PAGE = "page";

    private static final String FICHIER = "boite_noire";
    private static final String RAISON = "raison";
    private static final String MOMENT = "moment";
    private static final String DETAIL = "detail";
    private static final String LU_JUSQU_A = "lu_jusqu_a";
    private static final int DETAIL_MAX = 4_000;

    private static boolean armee;

    private BoiteNoire() {}

    public static synchronized void armer(Context context) {
        if (armee) return;
        armee = true;
        Context application = context.getApplicationContext();
        Thread.UncaughtExceptionHandler suivant = Thread.getDefaultUncaughtExceptionHandler();
        Thread.setDefaultUncaughtExceptionHandler((fil, erreur) -> {
            noter(application, CRASH, fil.getName() + "\n" + Log.getStackTraceString(erreur));
            if (suivant != null) suivant.uncaughtException(fil, erreur);
        });
    }

    // WHY: le processus meurt juste après. Une écriture différée, comme apply(), serait perdue.
    static void noter(Context context, String raison, String detail) {
        try {
            memoire(context)
                .edit()
                .putString(RAISON, raison)
                .putLong(MOMENT, System.currentTimeMillis())
                .putString(DETAIL, detail.substring(0, Math.min(detail.length(), DETAIL_MAX)))
                .commit();
        } catch (RuntimeException ignore) {}
    }

    public static Arret dernierArret(Context context) {
        SharedPreferences memoire = memoire(context);
        long lu = memoire.getLong(LU_JUSQU_A, 0);
        long moment = memoire.getLong(MOMENT, 0);
        if (moment > lu) {
            return new Arret(
                memoire.getString(RAISON, CRASH),
                moment,
                memoire.getString(DETAIL, "")
            );
        }
        return Build.VERSION.SDK_INT >= Build.VERSION_CODES.R ? selonAndroid(context, lu) : null;
    }

    public static void oublier(Context context) {
        memoire(context).edit().putLong(LU_JUSQU_A, System.currentTimeMillis()).apply();
    }

    @RequiresApi(Build.VERSION_CODES.R)
    private static Arret selonAndroid(Context context, long lu) {
        ActivityManager gestionnaire = context.getSystemService(ActivityManager.class);
        for (ApplicationExitInfo sortie : gestionnaire.getHistoricalProcessExitReasons(null, 0, 5)) {
            String raison = raison(sortie);
            if (raison == null || sortie.getTimestamp() <= lu) continue;
            return new Arret(raison, sortie.getTimestamp(), String.valueOf(sortie.getDescription()));
        }
        return null;
    }

    // WHY: Android ferme sans cesse les applications laissées à l'arrière-plan pour reprendre leur
    // mémoire. Seule une fermeture sous les yeux de l'athlète est une panne.
    @RequiresApi(Build.VERSION_CODES.R)
    private static String raison(ApplicationExitInfo sortie) {
        boolean aLEcran = sortie.getImportance() <= RunningAppProcessInfo.IMPORTANCE_VISIBLE;
        return switch (sortie.getReason()) {
            case ApplicationExitInfo.REASON_CRASH -> CRASH;
            case ApplicationExitInfo.REASON_CRASH_NATIVE -> NATIF;
            case ApplicationExitInfo.REASON_ANR -> BLOCAGE;
            case ApplicationExitInfo.REASON_LOW_MEMORY -> aLEcran ? MEMOIRE : null;
            default -> null;
        };
    }

    private static SharedPreferences memoire(Context context) {
        return context.getSharedPreferences(FICHIER, Context.MODE_PRIVATE);
    }
}
