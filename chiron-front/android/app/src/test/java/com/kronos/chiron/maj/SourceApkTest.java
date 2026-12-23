package com.kronos.chiron.maj;

import static org.junit.Assert.assertFalse;
import static org.junit.Assert.assertTrue;

import org.junit.Test;

public class SourceApkTest {

    private static final String PUBLICATION =
        "https://github.com/Kronos131-dev/Chiron/releases/download/android-v1.209/chiron.apk";

    @Test
    public void estConnue_seulementPourNosPublications() {
        assertTrue(SourceApk.estConnue(PUBLICATION));
        assertFalse(SourceApk.estConnue(PUBLICATION.replace("https", "http")));
        assertFalse(SourceApk.estConnue(PUBLICATION.replace("Kronos131-dev", "autre")));
        assertFalse(SourceApk.estConnue(PUBLICATION.replace("android-v1.209", "../../../x")));
        assertFalse(SourceApk.estConnue(null));
    }

    @Test
    public void correspond_refuseUneEmpreinteAbsenteOuDifferente() {
        byte[] calculee = { 0x0a, (byte) 0xff };
        assertTrue(SourceApk.correspond("sha256:0aff", calculee));
        assertFalse(SourceApk.correspond("sha256:0afe", calculee));
        assertFalse(SourceApk.correspond(null, calculee));
    }
}
