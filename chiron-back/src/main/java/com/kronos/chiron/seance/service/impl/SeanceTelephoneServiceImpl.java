package com.kronos.chiron.seance.service.impl;

import com.kronos.chiron.seance.dto.ActionSeanceDto;
import com.kronos.chiron.seance.dto.OrdreSeanceDto;
import com.kronos.chiron.seance.dto.OrdreSuiviDto;
import com.kronos.chiron.seance.dto.RepereExerciceDto;
import com.kronos.chiron.seance.dto.SeanceOuverteDto;
import com.kronos.chiron.seance.dto.SeanceTelephoneDto;
import com.kronos.chiron.seance.model.EtatOrdre;
import com.kronos.chiron.seance.model.OrdreSeance;
import com.kronos.chiron.seance.model.SeanceTelephone;
import com.kronos.chiron.seance.persistence.OrdreSeanceRepository;
import com.kronos.chiron.seance.persistence.SeanceTelephoneRepository;
import com.kronos.chiron.seance.service.SeanceTelephoneService;
import com.kronos.chiron.utilisateur.model.Utilisateur;
import com.kronos.chiron.utilisateur.persistence.UtilisateurRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import tools.jackson.databind.json.JsonMapper;

import java.time.Clock;
import java.time.Duration;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

import static com.kronos.chiron.core.exceptions.ErrorFactory.conflict;
import static com.kronos.chiron.core.exceptions.ErrorFactory.notFound;

@Service
@RequiredArgsConstructor
public class SeanceTelephoneServiceImpl implements SeanceTelephoneService {

    private static final Duration SEANCE_OUBLIEE = Duration.ofHours(12);
    private static final int ORDRES_RAPPELES = 5;

    private final SeanceTelephoneRepository seances;
    private final OrdreSeanceRepository ordres;
    private final UtilisateurRepository utilisateurs;
    private final JsonMapper json;
    private final Clock clock;

    @Transactional
    @Override
    public void suivre(String username, SeanceTelephoneDto seance) {
        Long utilisateurId = utilisateur(username);
        ordres.oublierLesAutres(utilisateurId, seance.cle());
        seances.save(new SeanceTelephone(utilisateurId, seance.cle(), json.writeValueAsString(seance),
                LocalDateTime.now(clock)));
    }

    @Transactional
    @Override
    public List<OrdreSeanceDto> ordresEnAttente(String username, String cle) {
        Long utilisateurId = utilisateur(username);
        seances.findById(utilisateurId).filter(seance -> seance.getCle().equals(cle))
                .ifPresent(seance -> seance.setVueLe(LocalDateTime.now(clock)));
        return ordres.findByUtilisateurIdAndCleAndEtatOrderById(utilisateurId, cle, EtatOrdre.EN_ATTENTE).stream()
                .map(this::lire).toList();
    }

    @Transactional
    @Override
    public void conclure(String username, Long ordreId, boolean applique) {
        ordres.findByIdAndUtilisateurId(ordreId, utilisateur(username))
                .ifPresent(ordre -> ordre.setEtat(applique ? EtatOrdre.APPLIQUE : EtatOrdre.REFUSE));
    }

    @Transactional
    @Override
    public void oublier(String username, String cle) {
        Long utilisateurId = utilisateur(username);
        ordres.oublier(utilisateurId, cle);
        seances.findById(utilisateurId).filter(seance -> seance.getCle().equals(cle)).ifPresent(seances::delete);
    }

    @Transactional(readOnly = true)
    @Override
    public Optional<SeanceOuverteDto> ouverte(Long utilisateurId) {
        LocalDateTime limite = LocalDateTime.now(clock).minus(SEANCE_OUBLIEE);
        return seances.findById(utilisateurId).filter(seance -> seance.getVueLe().isAfter(limite))
                .map(seance -> new SeanceOuverteDto(json.readValue(seance.getContenu(), SeanceTelephoneDto.class),
                        seance.getVueLe()));
    }

    @Transactional(readOnly = true)
    @Override
    public List<OrdreSuiviDto> derniersOrdres(Long utilisateurId, String cle) {
        List<OrdreSeance> tous = ordres.findByUtilisateurIdAndCleOrderById(utilisateurId, cle);
        return tous.stream().skip(Math.max(0, tous.size() - ORDRES_RAPPELES))
                .map(ordre -> new OrdreSuiviDto(ordre.getResume(), ordre.getEtat())).toList();
    }

    // WHY: l'athlète continue sa séance pendant que l'assistant réfléchit. Les identifiants des exercices et
    // des séries, pris au moment de l'ordre, permettent au téléphone de retrouver ceux dont il parlait.
    @Transactional
    @Override
    public Long ordonner(Long utilisateurId, SeanceTelephoneDto seance, List<ActionSeanceDto> actions,
            String resume) {
        OrdreSeanceDto contenu = new OrdreSeanceDto(null, actions,
                seance.exercices().stream().map(RepereExerciceDto::de).toList());
        return ordres.save(OrdreSeance.builder().utilisateurId(utilisateurId).cle(seance.cle())
                .contenu(json.writeValueAsString(contenu)).resume(resume).etat(EtatOrdre.EN_ATTENTE)
                .creeLe(LocalDateTime.now(clock)).build()).getId();
    }

    @Transactional
    @Override
    public void annuler(Long utilisateurId, Long ordreId) {
        OrdreSeance ordre = ordres.findByIdAndUtilisateurId(ordreId, utilisateurId)
                .filter(trouve -> trouve.getEtat() == EtatOrdre.EN_ATTENTE)
                .orElseThrow(() -> conflict("Ce changement est déjà passé dans la séance : fais le changement "
                        + "inverse avec modifierSeanceEnCours, ou directement dans la séance."));
        ordre.setEtat(EtatOrdre.ANNULE);
    }

    private OrdreSeanceDto lire(OrdreSeance ordre) {
        OrdreSeanceDto contenu = json.readValue(ordre.getContenu(), OrdreSeanceDto.class);
        return new OrdreSeanceDto(ordre.getId(), contenu.actions(), contenu.reperes());
    }

    private Long utilisateur(String username) {
        return utilisateurs.findByUsername(username).map(Utilisateur::getId)
                .orElseThrow(() -> notFound("Utilisateur introuvable"));
    }
}
