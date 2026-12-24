package com.kronos.chiron.mcp.service;

import com.kronos.chiron.mcp.dto.AccesMcpDto;
import com.kronos.chiron.mcp.dto.AutorisationRequest;
import com.kronos.chiron.mcp.dto.ClientInscritDto;
import com.kronos.chiron.mcp.dto.ClientMcpDto;
import com.kronos.chiron.mcp.dto.CompteOuvert;
import com.kronos.chiron.mcp.dto.EchangeRequest;
import com.kronos.chiron.mcp.dto.InscriptionClientRequest;
import com.kronos.chiron.mcp.dto.JetonsDto;
import com.kronos.chiron.mcp.dto.RedirectionDto;
import java.util.List;
import java.util.Optional;

public interface AccesMcpService {

    ClientInscritDto inscrire(InscriptionClientRequest demande);

    ClientMcpDto presenter(String clientId, String redirection);

    RedirectionDto repondre(String username, AutorisationRequest demande);

    JetonsDto echanger(EchangeRequest demande);

    void revoquer(String jeton);

    Optional<CompteOuvert> ouvrir(String jeton);

    List<AccesMcpDto> lister(String username);

    void supprimer(String username, Long id);

    String emetteur();

    String ressource();
}
