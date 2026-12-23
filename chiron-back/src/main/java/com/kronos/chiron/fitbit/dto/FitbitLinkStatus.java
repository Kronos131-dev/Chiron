package com.kronos.chiron.fitbit.dto;

import java.time.LocalDateTime;

public record FitbitLinkStatus(
        boolean linked,
        boolean needsReconnect,
        String fitbitUserId,
        String scope,
        LocalDateTime linkedAt,
        LocalDateTime expireLe) {
    public static FitbitLinkStatus notLinked() {
        return new FitbitLinkStatus(false, false, null, null, null, null);
    }
}
