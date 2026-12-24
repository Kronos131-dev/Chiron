package com.kronos.chiron.mcp.service;

import com.kronos.chiron.mcp.dto.CompteOuvert;
import com.kronos.chiron.mcp.dto.EnteteMcp;
import com.kronos.chiron.mcp.dto.ReponseMcp;
import tools.jackson.databind.JsonNode;

public interface ServeurMcp {

    ReponseMcp traiter(EnteteMcp entete, JsonNode message, CompteOuvert compte);
}
