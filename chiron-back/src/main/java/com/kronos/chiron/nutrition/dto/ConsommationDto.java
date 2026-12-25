package com.kronos.chiron.nutrition.dto;

import com.kronos.chiron.nutrition.model.Consommation;
import com.kronos.chiron.nutrition.model.MomentRepas;
import com.kronos.chiron.nutrition.model.UniteMenagere;

public record ConsommationDto(Long id, MomentRepas moment, AlimentDto aliment, double quantiteG, UniteMenagere unite,
        double quantite, MacrosDto macros, String lot, String lotNom, Long repasPrevuId,
        boolean duPlanning) {

    public static ConsommationDto de(Consommation c) {
        return new ConsommationDto(c.getId(), c.getMoment(), AlimentDto.de(c.getAliment()), c.getQuantiteG(),
                c.getUnite(), c.getQuantite(), MacrosDto.de(c.getAliment(), c.getQuantiteG()).arrondis(), c.getLot(),
                c.getLotNom(), c.getRepasPrevuId(), c.vientDuPlanning());
    }
}
