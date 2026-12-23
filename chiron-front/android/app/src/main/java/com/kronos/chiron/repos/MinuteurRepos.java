package com.kronos.chiron.repos;

import android.Manifest;
import android.app.AlarmManager;
import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.content.pm.PackageManager;
import android.os.Build;
import androidx.core.app.NotificationCompat;
import androidx.core.app.NotificationManagerCompat;
import androidx.core.content.ContextCompat;
import com.kronos.chiron.MainActivity;
import com.kronos.chiron.R;

// WHY: téléphone verrouillé, Android endort la page et son compte à rebours. Le système tient donc
// l'heure de fin à sa place : la notification décompte toute seule et une alarme exacte prévient,
// même si le processus a été tué entre-temps. Tout vit dans les préférences pour cette raison.
final class MinuteurRepos {

    static final String ACTION_PLUS = "com.kronos.chiron.repos.PLUS";
    static final String ACTION_PASSER = "com.kronos.chiron.repos.PASSER";
    static final String ACTION_FIN = "com.kronos.chiron.repos.FIN";

    static final int PAS_S = 15;

    private static final String PREFERENCES = "repos";
    private static final String CANAL_DECOMPTE = "repos";
    private static final String CANAL_FIN = "repos_fin";
    private static final int DECOMPTE = 7401;
    private static final int TERMINE = 7402;
    private static final long FIN_VISIBLE_MS = 90_000L;
    private static final long FILET_MS = 60_000L;
    private static final long[] VIBRATION = { 0, 250, 120, 250, 120, 400 };
    private static final int CUIVRE = 0xFFFFB779;

    private final Context contexte;
    private final SharedPreferences memoire;

    MinuteurRepos(Context contexte) {
        this.contexte = contexte.getApplicationContext();
        this.memoire = this.contexte.getSharedPreferences(PREFERENCES, Context.MODE_PRIVATE);
    }

    long fin() {
        return memoire.getLong("fin", 0L);
    }

    int duree() {
        return memoire.getInt("duree", 0);
    }

    boolean enCours() {
        return fin() > System.currentTimeMillis();
    }

    void retenirLesTextes(Textes textes) {
        textes.ecrire(memoire.edit()).apply();
    }

    void demarrer(long fin, int duree) {
        memoire.edit().putLong("fin", fin).putInt("duree", duree).apply();
        notifications().cancel(TERMINE);
        armer(fin);
    }

    void prolonger(int secondes) {
        if (!enCours()) return;
        demarrer(fin() + secondes * 1000L, duree() + secondes);
    }

    void arreter() {
        memoire.edit().remove("fin").remove("duree").apply();
        alarmes().cancel(intention(ACTION_FIN));
        cacherLeDecompte();
    }

    // WHY: l'expiration de cette notification n'est qu'un filet, si l'alarme de fin ne passait pas.
    // Réglée sur la même seconde que l'alarme, elle efface parfois l'annonce « Repos terminé » qui
    // vient d'être posée, et le téléphone verrouillé ne prévient plus.
    void montrerLeDecompte() {
        if (!enCours() || !peutNotifier()) return;
        creerLesCanaux();
        Textes textes = Textes.lire(memoire);
        long fin = fin();
        NotificationCompat.Builder constructeur = base(CANAL_DECOMPTE, textes.titre, textes.suite)
            .setOngoing(true)
            .setSilent(true)
            .setOnlyAlertOnce(true)
            .setShowWhen(true)
            .setWhen(fin)
            .setUsesChronometer(true)
            .setChronometerCountDown(true)
            .setRequestPromotedOngoing(true)
            .setTimeoutAfter(fin + FILET_MS - System.currentTimeMillis())
            .addAction(0, textes.plus, intention(ACTION_PLUS))
            .addAction(0, textes.passer, intention(ACTION_PASSER));
        poster(DECOMPTE, constructeur.build());
    }

    void cacherLeDecompte() {
        notifications().cancel(DECOMPTE);
    }

    void oublierLaFin() {
        notifications().cancel(TERMINE);
    }

    void annoncerLaFin() {
        cacherLeDecompte();
        if (!peutNotifier()) return;
        creerLesCanaux();
        Textes textes = Textes.lire(memoire);
        poster(
            TERMINE,
            base(CANAL_FIN, textes.fini, textes.suite)
                .setAutoCancel(true)
                .setPriority(NotificationCompat.PRIORITY_HIGH)
                .setDefaults(NotificationCompat.DEFAULT_SOUND)
                .setVibrate(VIBRATION)
                .setTimeoutAfter(FIN_VISIBLE_MS)
                .build()
        );
    }

    private NotificationCompat.Builder base(String canal, String titre, String texte) {
        Intent ouvrir = new Intent(contexte, MainActivity.class);
        ouvrir.setFlags(Intent.FLAG_ACTIVITY_SINGLE_TOP | Intent.FLAG_ACTIVITY_CLEAR_TOP);
        return new NotificationCompat.Builder(contexte, canal)
            .setSmallIcon(R.drawable.ic_repos)
            .setColor(CUIVRE)
            .setContentTitle(titre)
            .setContentText(texte)
            .setCategory(NotificationCompat.CATEGORY_WORKOUT)
            .setVisibility(NotificationCompat.VISIBILITY_PUBLIC)
            .setContentIntent(
                PendingIntent.getActivity(
                    contexte,
                    0,
                    ouvrir,
                    PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE
                )
            );
    }

    // WHY: la permission d'alarme exacte est accordée d'office depuis Android 13 et réglable à la main
    // sur Android 12. Refusée, une alarme approximative vaut mieux qu'une SecurityException.
    private void armer(long fin) {
        AlarmManager alarmes = alarmes();
        PendingIntent sonnerie = intention(ACTION_FIN);
        boolean exacte = Build.VERSION.SDK_INT < Build.VERSION_CODES.S || alarmes.canScheduleExactAlarms();
        if (exacte) alarmes.setExactAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, fin, sonnerie);
        else alarmes.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, fin, sonnerie);
    }

    private PendingIntent intention(String action) {
        Intent intention = new Intent(contexte, ReposReceiver.class).setAction(action);
        return PendingIntent.getBroadcast(
            contexte,
            0,
            intention,
            PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE
        );
    }

    private boolean peutNotifier() {
        return (
            Build.VERSION.SDK_INT < Build.VERSION_CODES.TIRAMISU ||
            ContextCompat.checkSelfPermission(contexte, Manifest.permission.POST_NOTIFICATIONS) ==
            PackageManager.PERMISSION_GRANTED
        );
    }

    private void poster(int numero, Notification notification) {
        try {
            notifications().notify(numero, notification);
        } catch (SecurityException refusee) {
            cacherLeDecompte();
        }
    }

    private void creerLesCanaux() {
        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.O) return;
        Textes textes = Textes.lire(memoire);
        NotificationChannel decompte = new NotificationChannel(
            CANAL_DECOMPTE,
            textes.titre,
            NotificationManager.IMPORTANCE_LOW
        );
        decompte.setShowBadge(false);
        NotificationChannel fin = new NotificationChannel(
            CANAL_FIN,
            textes.fini,
            NotificationManager.IMPORTANCE_HIGH
        );
        fin.setShowBadge(false);
        fin.enableVibration(true);
        fin.setVibrationPattern(VIBRATION);
        notifications().createNotificationChannel(decompte);
        notifications().createNotificationChannel(fin);
    }

    private NotificationManagerCompat notifications() {
        return NotificationManagerCompat.from(contexte);
    }

    private AlarmManager alarmes() {
        return (AlarmManager) contexte.getSystemService(Context.ALARM_SERVICE);
    }

    static final class Textes {

        final String titre;
        final String suite;
        final String fini;
        final String plus;
        final String passer;

        Textes(String titre, String suite, String fini, String plus, String passer) {
            this.titre = titre;
            this.suite = suite;
            this.fini = fini;
            this.plus = plus;
            this.passer = passer;
        }

        static Textes lire(SharedPreferences memoire) {
            return new Textes(
                memoire.getString("titre", "Repos"),
                memoire.getString("suite", ""),
                memoire.getString("fini", "Repos terminé"),
                memoire.getString("plus", "+15 s"),
                memoire.getString("passer", "Passer")
            );
        }

        SharedPreferences.Editor ecrire(SharedPreferences.Editor plume) {
            return plume
                .putString("titre", titre)
                .putString("suite", suite)
                .putString("fini", fini)
                .putString("plus", plus)
                .putString("passer", passer);
        }
    }
}
