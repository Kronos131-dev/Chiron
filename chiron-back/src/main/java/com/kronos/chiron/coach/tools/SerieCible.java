package com.kronos.chiron.coach.tools;

import dev.langchain4j.model.output.structured.Description;

public record SerieCible(@Description("Répétitions visées") Integer reps,
        @Description("Charge en kg, 0 au poids du corps") Double poids) {
}
