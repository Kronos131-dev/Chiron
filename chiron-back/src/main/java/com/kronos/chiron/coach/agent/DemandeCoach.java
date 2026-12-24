package com.kronos.chiron.coach.agent;

import com.kronos.chiron.coach.tools.Tour;
import com.kronos.chiron.core.ia.model.UsageIa;
import dev.langchain4j.data.message.ChatMessage;

import java.util.List;
import java.util.function.BooleanSupplier;

public record DemandeCoach(List<ChatMessage> messages, Tour tour, UsageIa usage, Ecoute ecoute,
        BooleanSupplier arretee) {
}
