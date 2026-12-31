package com.kronos.chiron.exercice.service.impl;

import static com.kronos.chiron.core.exceptions.ErrorFactory.notFound;
import static com.kronos.chiron.core.exceptions.ErrorFactory.badRequest;

import com.kronos.chiron.exercice.service.ExerciceDefinitionService;
import com.kronos.chiron.exercice.service.Miniature;
import com.kronos.chiron.exercice.service.RechercheExercices;

import com.kronos.chiron.exercice.dto.ExerciceCatalogueDto;
import com.kronos.chiron.exercice.dto.ExerciceDefinitionDto;
import com.kronos.chiron.exercice.model.ExerciceDefinition;
import com.kronos.chiron.exercice.model.MuscleGroup;
import com.kronos.chiron.exercice.model.NiveauDifficulte;
import com.kronos.chiron.exercice.model.TypeEquipement;
import com.kronos.chiron.exercice.persistence.ExerciceDefinitionRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.core.io.ByteArrayResource;
import org.springframework.core.io.Resource;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.servlet.support.ServletUriComponentsBuilder;

import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.util.Comparator;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.function.Function;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class ExerciceDefinitionServiceImpl implements ExerciceDefinitionService {

    private static final Duration VALIDITE_DU_CATALOGUE = Duration.ofMinutes(10);
    private static final int RESULTATS_MAX = 50;
    private static final int LARGEUR_MIN = 80;
    private static final int LARGEUR_MAX = 960;

    private final ExerciceDefinitionRepository repository;
    private final RechercheExercices recherche;
    private final Clock clock;

    private volatile CatalogueGarde catalogueGarde;

    @Transactional(readOnly = true)
    @Override
    public List<ExerciceDefinitionDto> search(String q, String muscle, String equipement, String difficulte) {
        MuscleGroup muscleEnum = muscle != null ? MuscleGroup.valueOf(muscle) : null;
        TypeEquipement equipementEnum = equipement != null ? TypeEquipement.valueOf(equipement) : null;
        NiveauDifficulte difficulteEnum = difficulte != null ? NiveauDifficulte.valueOf(difficulte) : null;
        List<Long> ids = recherche.chercher(q, muscleEnum, equipementEnum, difficulteEnum)
                .stream()
                .limit(RESULTATS_MAX)
                .toList();
        Map<Long, ExerciceDefinition> parId = repository.findAllById(ids).stream()
                .collect(Collectors.toMap(ExerciceDefinition::getId, Function.identity()));

        return ids.stream()
                .map(parId::get)
                .filter(Objects::nonNull)
                .map(this::toDto)
                .toList();
    }

    @Transactional(readOnly = true)
    @Override
    public List<ExerciceCatalogueDto> catalogue() {
        CatalogueGarde garde = catalogueGarde;
        Instant maintenant = clock.instant();
        if (garde == null || !maintenant.isBefore(garde.expire())) {
            garde = new CatalogueGarde(lireLeCatalogue(), maintenant.plus(VALIDITE_DU_CATALOGUE));
            catalogueGarde = garde;
        }
        return garde.fiches();
    }

    private List<ExerciceCatalogueDto> lireLeCatalogue() {
        return repository.findAll().stream()
                .sorted(Comparator.comparing(ExerciceDefinition::getUsageCount).reversed()
                        .thenComparing(ExerciceDefinition::nomAffiche, String.CASE_INSENSITIVE_ORDER))
                .map(this::toCatalogue)
                .toList();
    }

    @Transactional(readOnly = true)
    @Override
    public List<ExerciceDefinitionDto> fiches() {
        return repository.findAll().stream().map(this::toDto).toList();
    }

    @Transactional(readOnly = true)
    @Override
    public ExerciceDefinitionDto getById(Long id) {
        return repository.findById(id)
                .map(this::toDto)
                .orElseThrow(() -> notFound("Exercice non trouvé : " + id));
    }

    @Transactional(readOnly = true)
    @Override
    public Resource streamImage(Long id, int index, Integer largeur) {
        if (index != 0 && index != 1) throw badRequest("Index image invalide : " + index);

        if (!repository.existsById(id))
            throw notFound("Exercice non trouvé : " + id);

        byte[] data = index == 0 ? repository.findImage0ById(id) : repository.findImage1ById(id);
        if (data == null || data.length == 0)
            throw notFound("Pas d'image pour l'exercice : " + id + " index " + index);

        return new ByteArrayResource(largeur == null ? data : Miniature.reduire(data, borner(largeur)));
    }

    private static int borner(int largeur) {
        return Math.clamp(largeur, LARGEUR_MIN, LARGEUR_MAX);
    }

    private String buildBaseUrl() {
        try {
            return ServletUriComponentsBuilder.fromCurrentContextPath().toUriString();
        } catch (IllegalStateException e) {
            return "";
        }
    }

    ExerciceDefinitionDto toDto(ExerciceDefinition e) {
        String base = buildBaseUrl();
        String imageUrl = e.getGifPath() != null ? base + "/api/exercices/" + e.getId() + "/image/0" : null;
        String imageUrl2 = e.getGifPath() != null ? base + "/api/exercices/" + e.getId() + "/image/1" : null;
        return new ExerciceDefinitionDto(
                e.getId(),
                e.getNomFr(),
                e.getNomEn(),
                imageUrl,
                imageUrl2,
                e.getMusclePrincipal(),
                e.getMusclesSecondaires(),
                e.getTypeEquipement(),
                e.getDifficulte(),
                e.getDescriptionFr(),
                e.getDescriptionEn(),
                e.getCardioType(),
                e.getWodType(),
                e.getMouvement(),
                e.isUnilateral(),
                e.getCharges(),
                e.getResumeFr(),
                e.getResumeEn(),
                e.getMiseEnPlaceFr(),
                e.getMiseEnPlaceEn(),
                e.getErreursFr(),
                e.getErreursEn(),
                List.copyOf(e.getAlias()));
    }

    private ExerciceCatalogueDto toCatalogue(ExerciceDefinition e) {
        return new ExerciceCatalogueDto(
                e.getId(),
                e.getNomFr(),
                e.getNomEn(),
                List.copyOf(e.getAlias()),
                e.getMusclePrincipal(),
                List.copyOf(e.getMusclesSecondaires()),
                e.getTypeEquipement(),
                e.getMouvement(),
                e.getDifficulte(),
                e.isUnilateral(),
                e.getCharges(),
                e.getGifPath() != null,
                e.getCardioType(),
                e.getWodType(),
                e.getFamille(),
                e.getVarianteDe(),
                e.getOptionFr(),
                e.getOptionEn());
    }

    private record CatalogueGarde(List<ExerciceCatalogueDto> fiches, Instant expire) {
    }
}
