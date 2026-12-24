package com.kronos.chiron.nutrition.dto;

import com.kronos.chiron.nutrition.model.MomentRepas;
import com.kronos.chiron.nutrition.model.UniteMenagere;

public record LigneRetireeDto(MomentRepas moment, Long alimentId, double quantiteG, UniteMenagere unite,
        double quantite, String lot, String lotNom, Long repasPrevuId) {

    public static LigneRetireeDto de(ConsommationDto c) {
        return new LigneRetireeDto(c.moment(), c.aliment().id(), c.quantiteG(), c.unite(), c.quantite(), c.lot(),
                c.lotNom(), c.repasPrevuId());
    }
}
