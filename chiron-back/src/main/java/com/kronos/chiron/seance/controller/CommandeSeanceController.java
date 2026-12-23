package com.kronos.chiron.seance.controller;

import com.kronos.chiron.seance.dto.CommandeSeanceDto;
import com.kronos.chiron.seance.dto.CommandeSeanceRequest;
import com.kronos.chiron.seance.service.CommandeSeanceService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/seances")
@RequiredArgsConstructor
public class CommandeSeanceController {

    private final CommandeSeanceService commandes;

    @PostMapping("/commande")
    public CommandeSeanceDto comprendre(@Valid @RequestBody CommandeSeanceRequest demande, Authentication auth) {
        return commandes.comprendre(auth.getName(), demande);
    }
}
