package com.kronos.chiron.nutrition.service;

import com.kronos.chiron.nutrition.model.Aliment;
import com.kronos.chiron.nutrition.model.Consommation;
import com.kronos.chiron.nutrition.model.MomentRepas;
import com.kronos.chiron.nutrition.persistence.ConsommationRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.PageRequest;
import org.springframework.stereotype.Component;

import java.time.LocalDate;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.function.Predicate;

@Component
@RequiredArgsConstructor
public class HabitudesAlimentaires {

    private static final int MEMOIRE = 400;

    private final ConsommationRepository consommations;

    public Habitudes de(Long utilisateurId) {
        return new Habitudes(consommations.dernieres(utilisateurId, PageRequest.of(0, MEMOIRE)));
    }

    public record Habitudes(List<Consommation> dernieres) {

        public List<Consommation> unParAliment() {
            Map<Long, Consommation> parAliment = new LinkedHashMap<>();
            dernieres.stream().filter(c -> !c.getAliment().isArchive())
                    .forEach(c -> parAliment.putIfAbsent(c.getAliment().getId(), c));
            return List.copyOf(parAliment.values());
        }

        public Optional<Consommation> derniereFois(Aliment aliment) {
            return dernieres.stream().filter(c -> c.getAliment().getId().equals(aliment.getId())).findFirst();
        }

        public Optional<Aliment> nommeExactement(String cle) {
            return seul(nom -> AlimentsCourants.cle(nom).equals(cle));
        }

        public Optional<Aliment> seulNomme(String cle) {
            return seul(nom -> AlimentsCourants.cle(nom.split(",")[0]).equals(cle));
        }

        public List<Consommation> dernierRepas(MomentRepas moment, LocalDate avant) {
            return dernieres.stream().filter(c -> c.getMoment() == moment && c.getJour().isBefore(avant))
                    .map(Consommation::getJour).findFirst().map(jour -> du(jour, moment)).orElse(List.of());
        }

        public List<Consommation> du(LocalDate jour, MomentRepas moment) {
            return dernieres.stream().filter(c -> c.getMoment() == moment && c.getJour().equals(jour)).toList()
                    .reversed();
        }

        private Optional<Aliment> seul(Predicate<String> nom) {
            List<Aliment> trouves = unParAliment().stream().map(Consommation::getAliment)
                    .filter(aliment -> nom.test(aliment.getNom())).toList();
            return trouves.size() == 1 ? Optional.of(trouves.getFirst()) : Optional.empty();
        }
    }
}
