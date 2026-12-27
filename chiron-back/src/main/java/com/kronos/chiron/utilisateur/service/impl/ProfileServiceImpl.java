package com.kronos.chiron.utilisateur.service.impl;

import com.kronos.chiron.utilisateur.service.PhotosAnonymes;
import com.kronos.chiron.utilisateur.service.ProfileService;

import java.time.Clock;

import static com.kronos.chiron.core.exceptions.ErrorFactory.badRequest;
import static com.kronos.chiron.core.exceptions.ErrorFactory.forbidden;
import static com.kronos.chiron.core.exceptions.ErrorFactory.notFound;
import com.kronos.chiron.core.exceptions.ChironTechnicalException;

import com.kronos.chiron.fitbit.service.FitbitService;
import com.kronos.chiron.performance.service.PerformanceService;

import com.kronos.chiron.performance.dto.PerformanceSummaryDto;
import com.kronos.chiron.performance.model.PerformanceTier;
import com.kronos.chiron.utilisateur.dto.ProfileDto;
import com.kronos.chiron.seance.dto.SeanceSummaryDto;
import com.kronos.chiron.utilisateur.model.Role;
import com.kronos.chiron.seance.model.Seance;
import com.kronos.chiron.utilisateur.model.Utilisateur;
import com.kronos.chiron.seance.persistence.SeanceRepository;
import com.kronos.chiron.utilisateur.persistence.UtilisateurRepository;
import com.kronos.chiron.video.service.VideoSerieService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.data.domain.Limit;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.InvalidPathException;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.nio.file.StandardCopyOption;
import java.time.LocalDateTime;
import java.time.temporal.ChronoUnit;
import java.util.List;
import java.util.Map;
import java.util.regex.Pattern;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
@Slf4j
public class ProfileServiceImpl implements ProfileService {

    // WHY: le profil montre les dernieres seances, pas toutes. Le champ s'appelle
    // historiqueRecent et l'ecran les empile sans fin : un athlete de deux ans y chargeait des
    // centaines de seances a chaque ouverture, pour n'en lire que le haut.
    private static final Limit HISTORIQUE_RECENT = Limit.of(6);

    // WHY: l'image par défaut est un fichier du même dossier, partagé par tous les comptes. Seul
    // l'identifiant ajouté à l'envoi distingue la photo d'un athlète de ces images communes.
    private static final Pattern PHOTO_ENVOYEE = Pattern.compile(".*_[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}_.*");

    private final UtilisateurRepository utilisateurRepository;
    private final SeanceRepository seanceRepository;
    private final PerformanceService performanceService;
    private final FitbitService fitbitService;
    private final VideoSerieService videoSerieService;

    private final Clock clock;
    @Value("${chiron.uploads-dir:./uploads/images}")
    private String uploadsDir;

    @Transactional
    @Override
    public ProfileDto getProfile(String username, String requestUsername) {
        Utilisateur user = trouver(username);
        Utilisateur requestUser = trouver(requestUsername);
        refuserSiPrive(user, requestUser);

        boolean amICoach = user.getCoaches().contains(requestUser);
        boolean isMyCoach = requestUser.getCoaches().contains(user);

        int averageSeriesPerMonth = calculateAverageSeriesPerMonth(user.getId());
        String rank = calculateRank(averageSeriesPerMonth);
        user.setRank(rank);
        utilisateurRepository.save(user);

        List<Seance> programmes = seanceRepository.findProgrammes(username);
        List<SeanceSummaryDto> programmeSummaries = programmes.stream()
                .map(this::toSeanceSummaryDto)
                .collect(Collectors.toList());

        // WHY: l'agent crée la séance en base dès [startSession], avant le moindre exercice. Une
        // séance interactive abandonnée en cours de route laisse donc une coquille vide, sans un
        // seul exercice, que le profil affichait parmi les dernières batailles et comptait dans
        // le total. Ce n'est pas un entraînement : c'est une séance qui n'a jamais commencé.
        List<SeanceSummaryDto> historiqueSummaries = seanceRepository
                .findByUtilisateurUsernameAndHistoriqueTrueAndExercicesIsNotEmptyOrderByStartTimeDesc(username,
                        HISTORIQUE_RECENT)
                .stream()
                .map(this::toSeanceSummaryDto)
                .collect(Collectors.toList());
        int totalSessions = seanceRepository
                .countByUtilisateurUsernameAndHistoriqueTrueAndExercicesIsNotEmpty(username);

        PerformanceSummaryDto performanceSummary = performanceService.getSummary(username);

        return ProfileDto.builder()
                .username(user.getUsername())
                .icon(user.getIcon())
                .rank(rank)
                .isPublic(user.getIsPublic() != null ? user.getIsPublic() : false)
                .isMyCoach(isMyCoach)
                .amICoach(amICoach)
                .isAdmin(user.getRole() == Role.ADMIN || "kronos".equalsIgnoreCase(user.getUsername())
                        || "chiron".equalsIgnoreCase(user.getUsername()))
                .totalSessions(totalSessions)
                .averageSeriesPerMonth(averageSeriesPerMonth)
                .poidsCorps(user.getPoidsCorps())
                .performanceTier(performanceSummary.getOverallTier())
                .performanceTierLevel(performanceSummary.getOverallTierLevel())
                .programmes(programmeSummaries)
                .historiqueRecent(historiqueSummaries)
                .build();
    }

    @Transactional(readOnly = true)
    @Override
    public void exigerProfilVisible(String username, String requestUsername) {
        refuserSiPrive(trouver(username), trouver(requestUsername));
    }

    private Utilisateur trouver(String username) {
        return utilisateurRepository.findByUsername(username)
                .orElseThrow(() -> notFound("User not found : " + username));
    }

    private void refuserSiPrive(Utilisateur user, Utilisateur requestUser) {
        String requestUsername = requestUser.getUsername();
        boolean isRequestUserAdmin = requestUser.getRole() == Role.ADMIN || "kronos".equalsIgnoreCase(requestUsername)
                || "chiron".equalsIgnoreCase(requestUsername);
        if (!user.getUsername().equals(requestUsername) && !Boolean.TRUE.equals(user.getIsPublic())
                && !isRequestUserAdmin && !user.getCoaches().contains(requestUser)) {
            throw forbidden("Access denied. This profile is private.");
        }
    }

    @Transactional(readOnly = true)
    @Override
    public List<ProfileDto> searchProfiles(String query, String requestUsername) {
        Utilisateur requestUser = utilisateurRepository.findByUsername(requestUsername)
                .orElseThrow(() -> notFound("Requesting user not found"));

        boolean isRequestUserAdmin = requestUser.getRole() == Role.ADMIN || "kronos".equalsIgnoreCase(requestUsername)
                || "chiron".equalsIgnoreCase(requestUsername);

        return utilisateurRepository.findByUsernameContainingIgnoreCase(query).stream()
                .filter(user -> {
                    if (isRequestUserAdmin) return true;
                    boolean isMyCoach = user.getCoaches().contains(requestUser);
                    return isMyCoach || (user.getIsPublic() != null && user.getIsPublic());
                })
                .map(user -> ProfileDto.builder()
                        .username(user.getUsername())
                        .icon(user.getIcon())
                        .rank(user.getRank())
                        .isAdmin(user.getRole() == Role.ADMIN || "kronos".equalsIgnoreCase(user.getUsername())
                                || "chiron".equalsIgnoreCase(user.getUsername()))
                        .build())
                .collect(Collectors.toList());
    }

    @Transactional(readOnly = true)
    @Override
    public List<ProfileDto> getAllProfiles(String requestUsername) {
        Utilisateur requestUser = utilisateurRepository.findByUsername(requestUsername)
                .orElseThrow(() -> notFound("Requesting user not found"));

        boolean isRequestUserAdmin = requestUser.getRole() == Role.ADMIN || "kronos".equalsIgnoreCase(requestUsername)
                || "chiron".equalsIgnoreCase(requestUsername);

        List<Utilisateur> visibles = utilisateurRepository.findAll().stream()
                .filter(user -> {
                    if (isRequestUserAdmin) return true;
                    boolean isMyCoach = user.getCoaches().contains(requestUser);
                    return isMyCoach || (user.getIsPublic() != null && user.getIsPublic());
                })
                .toList();
        Map<Long, PerformanceTier> paliers = performanceService.getPaliers(visibles);
        return visibles.stream()
                .map(user -> {
                    PerformanceTier palier = paliers.get(user.getId());
                    return ProfileDto.builder()
                            .username(user.getUsername())
                            .icon(user.getIcon())
                            .rank(user.getRank())
                            .isAdmin(user.getRole() == Role.ADMIN || "kronos".equalsIgnoreCase(user.getUsername())
                                    || "chiron".equalsIgnoreCase(user.getUsername()))
                            .performanceTier(palier.getNom())
                            .performanceTierLevel(palier.getLevel())
                            .build();
                })
                .collect(Collectors.toList());
    }

    @Transactional
    @Override
    public void updateVisibility(String username, boolean isPublic) {
        Utilisateur user = utilisateurRepository.findByUsername(username)
                .orElseThrow(() -> notFound("User not found"));
        user.setIsPublic(isPublic);
        utilisateurRepository.save(user);
    }

    @Transactional
    @Override
    public String updateIcon(String username, MultipartFile file) {
        Utilisateur user = utilisateurRepository.findByUsername(username)
                .orElseThrow(() -> notFound("User not found"));

        if (file.isEmpty()) {
            throw badRequest("File is empty");
        }

        try {
            Path uploadPath = Paths.get(uploadsDir).toAbsolutePath().normalize();

            if (!Files.exists(uploadPath)) {
                Files.createDirectories(uploadPath);
            }

            String fileName = PhotosAnonymes.nouveauNom(file.getOriginalFilename());
            Path filePath = uploadPath.resolve(fileName);

            Files.copy(file.getInputStream(), filePath, StandardCopyOption.REPLACE_EXISTING);

            String ancienne = user.getIcon();
            user.setIcon(fileName);
            utilisateurRepository.save(user);
            effacerPhoto(ancienne);

            return fileName;

        } catch (IOException e) {
            throw new ChironTechnicalException("Error while saving the image", e);
        }
    }

    @Transactional
    @Override
    public void addCoach(String username, String coachUsername) {
        Utilisateur user = utilisateurRepository.findByUsername(username)
                .orElseThrow(() -> notFound("User not found"));
        Utilisateur coach = utilisateurRepository.findByUsername(coachUsername)
                .orElseThrow(() -> notFound("Coach not found"));

        user.addCoach(coach);
        utilisateurRepository.save(user);
    }

    @Transactional
    @Override
    public void removeCoach(String username, String coachUsername) {
        Utilisateur user = utilisateurRepository.findByUsername(username)
                .orElseThrow(() -> notFound("User not found"));
        Utilisateur coach = utilisateurRepository.findByUsername(coachUsername)
                .orElseThrow(() -> notFound("Coach not found"));

        user.removeCoach(coach);
        utilisateurRepository.save(user);
    }

    @Transactional
    @Override
    public void deleteProfile(String username, String requestUsername) {
        Utilisateur userToDelete = utilisateurRepository.findByUsername(username)
                .orElseThrow(() -> notFound("User to delete not found"));

        Utilisateur requestUser = utilisateurRepository.findByUsername(requestUsername)
                .orElseThrow(() -> notFound("Requesting user not found"));

        boolean isRequestUserAdmin = requestUser.getRole() == Role.ADMIN || "kronos".equalsIgnoreCase(requestUsername)
                || "chiron".equalsIgnoreCase(requestUsername);

        if (!username.equals(requestUsername) && !isRequestUserAdmin) {
            throw forbidden("Access denied. You can only delete your own profile.");
        }

        for (Utilisateur coach : userToDelete.getCoaches()) {
            coach.getCoachedUsers().remove(userToDelete);
        }
        for (Utilisateur coachedUser : userToDelete.getCoachedUsers()) {
            coachedUser.getCoaches().remove(userToDelete);
        }
        userToDelete.getCoaches().clear();
        userToDelete.getCoachedUsers().clear();

        fitbitService.revoquerAcces(userToDelete);
        videoSerieService.effacerCellesDe(userToDelete.getId());
        utilisateurRepository.delete(userToDelete);
        utilisateurRepository.flush();
        effacerPhoto(userToDelete.getIcon());
    }

    private void effacerPhoto(String nom) {
        if (nom == null || !PHOTO_ENVOYEE.matcher(nom).matches()) return;
        try {
            Path dossier = Paths.get(uploadsDir).toAbsolutePath().normalize();
            Path photo = dossier.resolve(nom).normalize();
            if (dossier.equals(photo.getParent())) Files.deleteIfExists(photo);
        } catch (IOException | InvalidPathException e) {
            log.warn("PHOTO_NON_EFFACEE : {}", e.getClass().getSimpleName());
        }
    }

    private int calculateAverageSeriesPerMonth(Long userId) {
        LocalDateTime oneMonthAgo = LocalDateTime.now(clock).minus(1, ChronoUnit.MONTHS);
        Integer count = seanceRepository.countTotalSeriesForUserSince(userId, oneMonthAgo);
        return count != null ? count : 0;
    }

    private String calculateRank(int averageSeries) {
        if (averageSeries >= 200) return "Olympien";
        if (averageSeries >= 150) return "Héros";
        if (averageSeries >= 100) return "Spartiate";
        if (averageSeries >= 50) return "Athlète";
        return "Citoyen";
    }

    private SeanceSummaryDto toSeanceSummaryDto(Seance seance) {
        int totalSeries = seance.getExercices().stream()
                .mapToInt(exo -> exo.getSeries().size())
                .sum();

        return SeanceSummaryDto.builder()
                .id(seance.getId())
                .titre(seance.getTitre())
                .startTime(seance.getStartTime())
                .numberOfExercises(seance.getExercices().size())
                .totalSeries(totalSeries)
                .historique(seance.isHistorique())
                .build();
    }
}
