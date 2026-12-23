package com.kronos.chiron.auth.controller;

import com.kronos.chiron.auth.dto.PreuveGoogleRequest;
import com.kronos.chiron.auth.service.ConnexionGoogleService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/settings/google")
@RequiredArgsConstructor
public class LiaisonGoogleController {

    private final ConnexionGoogleService service;

    @PostMapping
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void lier(@AuthenticationPrincipal UserDetails userDetails,
            @Valid @RequestBody PreuveGoogleRequest preuve) {
        service.lier(userDetails.getUsername(), preuve);
    }

    @DeleteMapping
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void delier(@AuthenticationPrincipal UserDetails userDetails) {
        service.delier(userDetails.getUsername());
    }
}
