package com.kronos.chiron.seance.controller;

import com.kronos.chiron.seance.dto.IssueOrdreRequest;
import com.kronos.chiron.seance.dto.OrdreSeanceDto;
import com.kronos.chiron.seance.dto.SeanceTelephoneDto;
import com.kronos.chiron.seance.service.SeanceTelephoneService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/api/seances/en-cours")
@RequiredArgsConstructor
public class SeanceTelephoneController {

    private final SeanceTelephoneService seances;

    @PutMapping
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void suivre(@Valid @RequestBody SeanceTelephoneDto seance, Authentication auth) {
        seances.suivre(auth.getName(), seance);
    }

    @DeleteMapping
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void oublier(@RequestParam String cle, Authentication auth) {
        seances.oublier(auth.getName(), cle);
    }

    @GetMapping("/ordres")
    public List<OrdreSeanceDto> ordres(@RequestParam String cle, Authentication auth) {
        return seances.ordresEnAttente(auth.getName(), cle);
    }

    @PutMapping("/ordres/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void conclure(@PathVariable Long id, @RequestBody IssueOrdreRequest issue, Authentication auth) {
        seances.conclure(auth.getName(), id, issue.applique());
    }
}
