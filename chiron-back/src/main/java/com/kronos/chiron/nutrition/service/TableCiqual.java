package com.kronos.chiron.nutrition.service;

import com.kronos.chiron.nutrition.model.Aliment;
import com.kronos.chiron.nutrition.model.SourceAliment;
import com.kronos.chiron.nutrition.persistence.AlimentRepository;
import com.kronos.chiron.nutrition.service.AlimentsCourants.Courant;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Component;

import java.util.HashMap;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.Set;
import java.util.stream.Collectors;
import java.util.stream.IntStream;

@Component
@RequiredArgsConstructor
public class TableCiqual {

    private static final String PRECISIONS = "[,(].*$";
    private static final String CRU = "\\bcrue?\\b";

    private final AlimentRepository repository;

    private volatile Contenu contenu;

    public String enListe() {
        return contenu().liste();
    }

    public Aliment produit(int numero) {
        List<Aliment> produits = contenu().produits();
        return numero > 0 && numero <= produits.size() ? produits.get(numero - 1) : null;
    }

    public Optional<Aliment> de(Courant courant) {
        return Optional.ofNullable(contenu().parNom().get(courant.nomDansLaTable()));
    }

    public Optional<Aliment> seulNomme(String cle) {
        return AlimentsCourants.ambigu(cle) ? Optional.empty() : Optional.ofNullable(contenu().uniques().get(cle));
    }

    private Contenu contenu() {
        Contenu courant = contenu;
        if (courant == null || courant.produits().isEmpty()) {
            courant = Contenu.de(repository.findBySourceAndArchiveFalseOrderById(SourceAliment.CIQUAL));
            contenu = courant;
        }
        return courant;
    }

    private record Contenu(List<Aliment> produits, String liste, Map<String, Aliment> parNom,
            Map<String, Aliment> uniques) {

        static Contenu de(List<Aliment> produits) {
            String liste = IntStream.range(0, produits.size())
                    .mapToObj(i -> (i + 1) + " " + produits.get(i).getNom()).collect(Collectors.joining("\n"));
            Map<String, Aliment> parNom = produits.stream()
                    .collect(Collectors.toMap(Aliment::getNom, produit -> produit, (premier, second) -> premier));
            return new Contenu(produits, liste, parNom, uniques(produits));
        }

        private static Map<String, Aliment> uniques(List<Aliment> produits) {
            Map<String, Aliment> uniques = new HashMap<>();
            Set<String> partages = new HashSet<>();
            for (Aliment produit : produits) {
                String cle = AlimentsCourants
                        .cleEntiere(produit.getNom().replaceFirst(PRECISIONS, "").replaceAll(CRU, ""));
                if (uniques.putIfAbsent(cle, produit) != null) partages.add(cle);
            }
            partages.forEach(uniques::remove);
            return uniques;
        }
    }
}
