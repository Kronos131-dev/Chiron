package com.kronos.chiron.nutrition.service;

import com.kronos.chiron.nutrition.model.Aliment;
import com.kronos.chiron.nutrition.persistence.AlimentRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

import java.time.Clock;
import java.util.ArrayList;
import java.util.List;
import java.util.Set;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;

class RechercheAlimentsTest {

    private final AlimentRepository repository = mock(AlimentRepository.class);
    private final RechercheAliments recherche = new RechercheAliments(repository, Clock.systemUTC());

    @BeforeEach
    void setUp() {
        List<Aliment> table = List.of(aliment(1, "Riz blanc, cru"), aliment(2, "Riz complet, cru"),
                aliment(3, "Farine de riz"), aliment(4, "Poulet, filet sans peau cru"), aliment(5, "Oeuf cru"));
        when(repository.findByProprietaireIsNullAndArchiveFalse()).thenReturn(table);
        when(repository.findByProprietaireIdAndArchiveFalse(7L)).thenReturn(List.of());
        when(repository.findAllById(any())).thenAnswer(appel -> {
            List<Long> ids = new ArrayList<>(appel.<List<Long>>getArgument(0));
            return table.stream().filter(a -> ids.contains(a.getId())).toList();
        });
    }

    @Test
    void chercher_foodStartingWithTheWord_comesBeforeTheOthers() {
        assertThat(noms("riz", Set.of())).first().asString().startsWith("Riz");
        assertThat(noms("riz", Set.of())).last().isEqualTo("Farine de riz");
    }

    @Test
    void chercher_foodAlreadyEaten_comesFirst() {
        assertThat(noms("riz", Set.of(2L))).first().isEqualTo("Riz complet, cru");
    }

    @Test
    void chercher_accentsTyposAndPlurals_stillFindTheFood() {
        assertThat(noms("œufs", Set.of())).containsExactly("Oeuf cru");
        assertThat(noms("poulett", Set.of())).containsExactly("Poulet, filet sans peau cru");
    }

    @Test
    void chercher_unknownWord_returnsNothing() {
        assertThat(noms("xylophone", Set.of())).isEmpty();
    }

    @Test
    void chercherMemeCuit_cookedFood_findsItsRawForm() {
        assertThat(cuits("riz blanc cuit")).containsExactly("Riz blanc, cru");
        assertThat(cuits("poulet grillé")).containsExactly("Poulet, filet sans peau cru");
    }

    @Test
    void chercherMemeCuit_onlyACookingWord_returnsNothing() {
        assertThat(cuits("grillé")).isEmpty();
    }

    private List<String> cuits(String q) {
        return recherche.chercherMemeCuit(q, 7L, Set.of(), 10).stream().map(Aliment::getNom).toList();
    }

    private List<String> noms(String q, Set<Long> familiers) {
        return recherche.chercher(q, 7L, familiers, 10).stream().map(Aliment::getNom).toList();
    }

    private static Aliment aliment(long id, String nom) {
        return Aliment.builder().id(id).nom(nom).build();
    }
}
