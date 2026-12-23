package com.kronos.chiron.fitbit.service;

import com.kronos.chiron.fitbit.dto.FitbitDashboardDto;
import com.kronos.chiron.fitbit.dto.FitbitLinkStatus;
import com.kronos.chiron.utilisateur.model.Utilisateur;

public interface FitbitService {

    class NotLinkedException extends RuntimeException {
    }

    class ExpiredException extends RuntimeException {
    }

    class InvalidStateException extends RuntimeException {
    }

    String buildAuthorizationUrl(String chironUsername);

    FitbitLinkStatus handleCallback(String code, String state);

    FitbitLinkStatus getStatus(String chironUsername);

    void unlink(String chironUsername, boolean effacerLesDonnees);

    void revoquerAcces(Utilisateur utilisateur);

    String getValidToken(String chironUsername);

    FitbitDashboardDto getDashboard(String chironUsername, int days);
}
