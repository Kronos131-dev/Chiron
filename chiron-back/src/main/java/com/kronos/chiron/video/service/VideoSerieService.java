package com.kronos.chiron.video.service;

import com.kronos.chiron.video.dto.EchecEnvoiVideoDto;
import com.kronos.chiron.video.dto.FichierVideoDto;
import com.kronos.chiron.video.dto.OuvertureVideoDto;
import com.kronos.chiron.video.dto.PlancheDto;
import com.kronos.chiron.video.dto.VideoDecriteDto;
import com.kronos.chiron.video.dto.VideoDto;

import java.io.InputStream;
import java.util.List;
import java.util.UUID;

public interface VideoSerieService {

    VideoDto ouvrir(Long utilisateurId, OuvertureVideoDto ouverture);

    VideoDto recevoir(Long utilisateurId, UUID cle, long debut, InputStream morceau);

    void signaler(Long utilisateurId, UUID cle, EchecEnvoiVideoDto echec);

    VideoDto lire(Long utilisateurId, UUID cle);

    void supprimer(Long utilisateurId, UUID cle);

    FichierVideoDto fichier(Long numero, long expire, String signature);

    List<VideoDecriteDto> decrire(Long utilisateurId);

    List<PlancheDto> apercu(Long utilisateurId, Long numero);

    List<PlancheDto> passage(Long utilisateurId, Long numero, double depuis, double duree);

    String lienTemporaire(Long utilisateurId, Long numero);

    void effacerCellesDe(Long utilisateurId);
}
