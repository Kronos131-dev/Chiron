package com.kronos.chiron.maj;

import java.util.Locale;

final class SourceApk {

    private static final String PUBLICATIONS =
        "https://github.com/Kronos131-dev/Chiron/releases/download/";
    private static final String PREFIXE_EMPREINTE = "sha256:";

    private SourceApk() {}

    static boolean estConnue(String url) {
        return url != null && url.startsWith(PUBLICATIONS) && !url.contains("..");
    }

    static boolean correspond(String attendue, byte[] calculee) {
        if (attendue == null || !attendue.startsWith(PREFIXE_EMPREINTE)) return false;
        StringBuilder hexa = new StringBuilder();
        for (byte octet : calculee) hexa.append(String.format(Locale.ROOT, "%02x", octet));
        return hexa.toString().equalsIgnoreCase(attendue.substring(PREFIXE_EMPREINTE.length()));
    }
}
