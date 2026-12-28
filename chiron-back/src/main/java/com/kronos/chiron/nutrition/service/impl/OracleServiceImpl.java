package com.kronos.chiron.nutrition.service.impl;

import com.kronos.chiron.nutrition.dto.AjoutDto;
import com.kronos.chiron.nutrition.dto.AjoutRepasRequest;
import com.kronos.chiron.nutrition.dto.AlimentDto;
import com.kronos.chiron.nutrition.dto.ConsommationDto;
import com.kronos.chiron.nutrition.dto.LigneAnalyseeDto;
import com.kronos.chiron.nutrition.dto.LigneNoteeDto;
import com.kronos.chiron.nutrition.dto.LigneRequest;
import com.kronos.chiron.nutrition.dto.MacrosDto;
import com.kronos.chiron.nutrition.dto.NouvelAlimentRequest;
import com.kronos.chiron.nutrition.dto.OracleRequest;
import com.kronos.chiron.nutrition.dto.RepasAnalyseDto;
import com.kronos.chiron.nutrition.dto.RepasDecrit;
import com.kronos.chiron.nutrition.dto.RepasNoteDto;
import com.kronos.chiron.nutrition.model.MomentRepas;
import com.kronos.chiron.nutrition.service.AlimentService;
import com.kronos.chiron.nutrition.service.AnalyseRepasService;
import com.kronos.chiron.nutrition.service.JournalAlimentaireService;
import com.kronos.chiron.nutrition.service.OracleService;
import com.kronos.chiron.nutrition.service.QuandMange;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

import java.time.Clock;
import java.time.LocalDate;
import java.util.List;
import java.util.Objects;
import java.util.Optional;
import java.util.stream.IntStream;

import static com.kronos.chiron.core.exceptions.ErrorFactory.conflict;

// WHY: l'analyse peut durer plusieurs secondes. Elle reste hors de toute transaction, pour ne pas garder une
// connexion à la base pendant qu'un modèle réfléchit.
@Service
@RequiredArgsConstructor
public class OracleServiceImpl implements OracleService {

    private final AnalyseRepasService analyse;
    private final AlimentService aliments;
    private final JournalAlimentaireService journal;
    private final Clock clock;

    @Override
    public RepasNoteDto noter(String username, OracleRequest demande) {
        List<Long> remplace = demande.remplace() == null ? List.of() : demande.remplace();
        String texte = demande.texte() == null ? "" : demande.texte();
        LocalDate jour = remplace.isEmpty()
                ? QuandMange.jour(texte, demande.jour(), LocalDate.now(clock))
                : demande.jour();
        Optional<AjoutDto> deja = journal.dejaAjoute(username, jour, demande.cle());
        if (deja.isPresent()) return dejaNote(deja.get());
        List<ConsommationDto> notes = notes(username, jour, remplace);
        MomentRepas moment = notes.isEmpty()
                ? QuandMange.moment(texte).orElse(demande.moment())
                : notes.getFirst().moment();
        RepasAnalyseDto lu = analyse.observer(username, new RepasDecrit(texte,
                demande.photos() == null ? List.of() : demande.photos(), notes, jour, moment, demande.langue()));
        if (lu.lignes().isEmpty()) {
            return new RepasNoteDto(journal.journee(username, jour), moment,
                    notes.stream().map(LigneNoteeDto::sure).toList(), null);
        }
        AjoutRepasRequest ajout = new AjoutRepasRequest(demande.cle(), jour, moment,
                lu.lignes().stream().map(l -> aNoter(username, l)).toList(), null, null, null);
        AjoutDto note = notes.isEmpty()
                ? journal.ajouter(username, ajout)
                : journal.remplacer(username, remplace, ajout);
        return repas(note, lu);
    }

    @Override
    public Optional<RepasNoteDto> dejaNote(String username, String cle) {
        return journal.dejaAjoute(username, cle).map(note -> dejaNote(note));
    }

    private List<ConsommationDto> notes(String username, LocalDate jour, List<Long> ids) {
        if (ids.isEmpty()) return List.of();
        List<ConsommationDto> notes = journal.journee(username, jour).consommations().stream()
                .filter(c -> ids.contains(c.id())).toList();
        if (notes.isEmpty()) throw conflict("Ce repas a changé depuis. Relis-le avant de le corriger.");
        return notes;
    }

    private LigneRequest aNoter(String username, LigneAnalyseeDto lue) {
        AlimentDto aliment = lue.aliment() == null ? creer(username, lue) : lue.aliment();
        return new LigneRequest(aliment.id(), lue.quantiteG(), lue.unite(), lue.quantite());
    }

    private AlimentDto creer(String username, LigneAnalyseeDto lue) {
        MacrosDto pour100 = lue.estimation();
        return aliments.creer(username, new NouvelAlimentRequest(lue.nom(), pour100.kcal(), pour100.proteines(),
                pour100.glucides(), pour100.lipides(), pour100.fibres(), null, !lue.valeursLues()));
    }

    // WHY: la même demande peut avoir été analysée deux fois en parallèle, avec deux lectures différentes. Le
    // journal garde la première : les détails de la seconde ne décrivent alors plus ses lignes.
    private static RepasNoteDto repas(AjoutDto note, RepasAnalyseDto lu) {
        List<ConsommationDto> lignes = lignes(note);
        boolean alignees = lignes.size() == lu.lignes().size() && IntStream.range(0, lignes.size())
                .allMatch(i -> lu.lignes().get(i).quantiteG() == lignes.get(i).quantiteG());
        if (!alignees) return dejaNote(note);
        return new RepasNoteDto(note.journee(), lignes.getFirst().moment(), IntStream.range(0, lignes.size())
                .mapToObj(i -> LigneNoteeDto.de(lignes.get(i), lu.lignes().get(i))).toList(), lu.question());
    }

    private static RepasNoteDto dejaNote(AjoutDto note) {
        List<ConsommationDto> lignes = lignes(note);
        return new RepasNoteDto(note.journee(), lignes.isEmpty() ? null : lignes.getFirst().moment(),
                lignes.stream().map(LigneNoteeDto::sure).toList(), null);
    }

    private static List<ConsommationDto> lignes(AjoutDto note) {
        return note.ajoutees().stream()
                .map(id -> note.journee().consommations().stream().filter(c -> c.id().equals(id)).findFirst()
                        .orElse(null))
                .filter(Objects::nonNull).toList();
    }
}
