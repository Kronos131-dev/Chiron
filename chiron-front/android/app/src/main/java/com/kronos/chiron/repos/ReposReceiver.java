package com.kronos.chiron.repos;

import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;

public class ReposReceiver extends BroadcastReceiver {

    @Override
    public void onReceive(Context contexte, Intent intention) {
        if (intention.getAction() == null) return;
        MinuteurRepos minuteur = new MinuteurRepos(contexte);
        switch (intention.getAction()) {
            case MinuteurRepos.ACTION_PLUS:
                minuteur.prolonger(MinuteurRepos.PAS_S);
                minuteur.montrerLeDecompte();
                break;
            case MinuteurRepos.ACTION_PASSER:
                minuteur.arreter();
                break;
            case MinuteurRepos.ACTION_FIN:
                if (ChironReposPlugin.aLEcran()) minuteur.cacherLeDecompte();
                else minuteur.annoncerLaFin();
                break;
            default:
                return;
        }
        ChironReposPlugin.signaler();
    }
}
