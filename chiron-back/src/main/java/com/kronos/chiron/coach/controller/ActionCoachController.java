package com.kronos.chiron.coach.controller;

import com.kronos.chiron.core.security.AuthenticatedUserService;
import com.kronos.chiron.coach.dto.ActionDto;
import com.kronos.chiron.coach.service.ActionCoachService;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/coach/actions")
@RequiredArgsConstructor
public class ActionCoachController {

    private final ActionCoachService actions;
    private final AuthenticatedUserService moi;

    @PostMapping("/{id}/annulation")
    public ActionDto annuler(@PathVariable Long id) {
        return actions.annuler(moi.getAuthenticatedUser().getId(), id);
    }
}
