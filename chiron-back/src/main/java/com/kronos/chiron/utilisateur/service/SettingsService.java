package com.kronos.chiron.utilisateur.service;

import com.kronos.chiron.utilisateur.dto.ReposPrefsDto;
import com.kronos.chiron.utilisateur.dto.StatueDto;

public interface SettingsService {

    void changePassword(String username, String currentPassword, String newPassword);

    void changeEmail(String username, String newEmail);

    void changeIdentity(String username, String prenom, String nom);

    String changeUsername(String username, String newUsername);

    void forgotPassword(String email);

    void resetPassword(String tokenValue, String newPassword);

    ReposPrefsDto getReposPrefs(String username);

    ReposPrefsDto updateReposPrefs(String username, ReposPrefsDto prefs);

    StatueDto getStatue(String username);

    StatueDto updateStatue(String username, StatueDto choix);
}
