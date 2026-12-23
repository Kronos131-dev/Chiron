package com.kronos.chiron.coquille;

import android.os.SystemClock;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

// WHY: l'écran de lancement s'efface dès que l'activité dessine, alors que la page n'a encore rien
// affiché : on voyait un écran vide entre les deux. La page dit elle-même quand elle est prête, et le
// délai de garde évite qu'une page en panne laisse le logo à l'écran pour toujours.
@CapacitorPlugin(name = "ChironCoquille")
public class ChironCoquillePlugin extends Plugin {

    private static final long GARDE_MS = 4_000L;

    private static volatile boolean prete;
    private static volatile long depart;

    public static void lancer() {
        prete = false;
        depart = SystemClock.uptimeMillis();
    }

    public static boolean seFaitAttendre() {
        return !prete && SystemClock.uptimeMillis() - depart < GARDE_MS;
    }

    @PluginMethod
    public void prete(PluginCall appel) {
        prete = true;
        appel.resolve();
    }
}
