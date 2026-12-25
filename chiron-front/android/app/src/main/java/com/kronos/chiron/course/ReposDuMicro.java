package com.kronos.chiron.course;

// WHY: une écoute permanente tient un moteur de reconnaissance éveillé, l'un des postes les plus
// coûteux d'une sortie. Deux minutes couvrent un feu rouge, où l'athlète reprend à la voix ; au-delà
// la pause est un ravitaillement ou un café, et rien ne justifie plus de garder le micro ouvert.
public final class ReposDuMicro {

    static final long ECOUTE_EN_PAUSE_MS = 2 * 60 * 1000L;

    private Long enPauseDepuis = null;
    private boolean couche = false;

    public void entrerEnPause(long maintenant) {
        enPauseDepuis = maintenant;
    }

    public boolean doitSeCoucher(long maintenant) {
        return !couche && enPauseDepuis != null && maintenant - enPauseDepuis >= ECOUTE_EN_PAUSE_MS;
    }

    public void seCoucher() {
        couche = true;
    }

    public boolean estCouche() {
        return couche;
    }

    public void seLever() {
        enPauseDepuis = null;
        couche = false;
    }
}
