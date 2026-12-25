package com.kronos.chiron.coquille;

import android.app.Activity;
import android.os.SystemClock;
import android.webkit.RenderProcessGoneDetail;
import android.webkit.WebView;
import com.getcapacitor.WebViewListener;

// WHY: quand la mémoire manque, Android tue le processus qui affiche la page. Si l'application ne dit
// rien, il la ferme aussi. On la remonte à la place, et la page retrouve d'elle-même la séance en
// cours. Deux morts rapprochées veulent dire que remonter ne sert à rien : on laisse alors faire.
public final class ReveilDeLaPage extends WebViewListener {

    private static final long RECHUTE_MS = 20_000L;

    private static long dernierReveil = -RECHUTE_MS;

    private final Activity activite;

    public ReveilDeLaPage(Activity activite) {
        this.activite = activite;
    }

    @Override
    public boolean onRenderProcessGone(WebView page, RenderProcessGoneDetail detail) {
        if (activite.hasWindowFocus()) {
            BoiteNoire.noter(activite, BoiteNoire.PAGE, detail.didCrash() ? "plantage" : "memoire");
        }
        long maintenant = SystemClock.elapsedRealtime();
        if (maintenant - dernierReveil < RECHUTE_MS) return false;
        dernierReveil = maintenant;
        activite.recreate();
        return true;
    }
}
