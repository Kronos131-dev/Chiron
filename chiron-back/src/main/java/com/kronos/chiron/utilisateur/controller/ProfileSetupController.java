package com.kronos.chiron.utilisateur.controller;

import static com.kronos.chiron.core.exceptions.ErrorFactory.notFound;

import com.kronos.chiron.programme.service.SeanceDeCourseService;
import com.kronos.chiron.utilisateur.dto.UserProfileSetupDto;
import com.kronos.chiron.utilisateur.model.Pratique;
import com.kronos.chiron.utilisateur.model.Utilisateur;
import com.kronos.chiron.utilisateur.persistence.UtilisateurRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;

import java.util.EnumSet;

@RestController
@RequestMapping("/api/profile-setup")
@RequiredArgsConstructor
public class ProfileSetupController {

    private final UtilisateurRepository utilisateurRepository;
    private final SeanceDeCourseService seanceDeCourse;

    @GetMapping
    public ResponseEntity<UserProfileSetupDto> getSetup(@AuthenticationPrincipal UserDetails userDetails) {
        Utilisateur user = utilisateurRepository.findByUsername(userDetails.getUsername())
                .orElseThrow(() -> notFound("Utilisateur introuvable"));
        return ResponseEntity.ok(toDto(user));
    }

    @PutMapping
    @Transactional
    public ResponseEntity<UserProfileSetupDto> saveSetup(@AuthenticationPrincipal UserDetails userDetails,
            @RequestBody UserProfileSetupDto dto) {
        Utilisateur user = utilisateurRepository.findByUsername(userDetails.getUsername())
                .orElseThrow(() -> notFound("Utilisateur introuvable"));

        boolean devientCoureur = dto.pratique() == Pratique.COURSE && user.getPratique() != Pratique.COURSE;

        user.setDateNaissance(dto.dateNaissance());
        user.setSexe(dto.sexe());
        user.setTailleCm(dto.tailleCm());
        if (dto.poidsCorps() != null) user.setPoidsCorps(dto.poidsCorps());
        if (dto.pratique() != null) user.setPratique(dto.pratique());
        user.setNiveauExperience(dto.niveauExperience());
        user.setObjectifPrincipal(dto.objectifPrincipal());
        user.setFrequenceVisee(dto.frequenceVisee());
        user.setMaterielDisponible(
                dto.materielDisponible() == null || dto.materielDisponible().isEmpty()
                        ? EnumSet.noneOf(com.kronos.chiron.exercice.model.TypeEquipement.class)
                        : EnumSet.copyOf(dto.materielDisponible()));
        user.setBlessures(dto.blessures());
        user.setPreferences(dto.preferences());
        user.setIsOnboarded(true);

        utilisateurRepository.save(user);
        if (devientCoureur) seanceDeCourse.offrir(user);
        return ResponseEntity.ok(toDto(user));
    }

    private UserProfileSetupDto toDto(Utilisateur u) {
        return new UserProfileSetupDto(
                u.getIsOnboarded(),
                u.getDateNaissance(),
                u.getSexe(),
                u.getTailleCm(),
                u.getPoidsCorps(),
                u.getPratique(),
                u.getNiveauExperience(),
                u.getObjectifPrincipal(),
                u.getFrequenceVisee(),
                u.getMaterielDisponible(),
                u.getBlessures(),
                u.getPreferences());
    }
}
