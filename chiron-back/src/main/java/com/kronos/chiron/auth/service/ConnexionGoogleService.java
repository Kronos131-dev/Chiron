package com.kronos.chiron.auth.service;

import com.kronos.chiron.auth.dto.AuthenticationResponse;
import com.kronos.chiron.auth.dto.DepartGoogleDto;
import com.kronos.chiron.auth.dto.DepartGoogleRequest;
import com.kronos.chiron.auth.dto.InscriptionGoogleRequest;
import com.kronos.chiron.auth.dto.PreuveGoogleRequest;
import com.kronos.chiron.auth.dto.RattachementGoogleRequest;
import com.kronos.chiron.auth.dto.RetourGoogleDto;
import com.kronos.chiron.auth.dto.SessionGoogleDto;

public interface ConnexionGoogleService {

    DepartGoogleDto partir(DepartGoogleRequest demande);

    RetourGoogleDto revenir(String code, String etat, String erreur);

    SessionGoogleDto ouvrirSession(PreuveGoogleRequest preuve);

    AuthenticationResponse inscrire(InscriptionGoogleRequest demande);

    AuthenticationResponse rattacher(RattachementGoogleRequest demande);

    void lier(String username, PreuveGoogleRequest preuve);

    void delier(String username);
}
