package com.kronos.chiron.coach.configuration;

import com.kronos.chiron.coach.agent.ChironAgent;
import com.kronos.chiron.coach.agent.ChironAgentRouter;
import com.kronos.chiron.coach.agent.ConversationMemoryManager;
import com.kronos.chiron.coach.tools.AdaptiveTools;
import com.kronos.chiron.coach.tools.AnalyseDieteTools;
import com.kronos.chiron.coach.tools.AppGuideTools;
import com.kronos.chiron.coach.tools.FitbitTools;
import com.kronos.chiron.coach.tools.MemoryTools;
import com.kronos.chiron.coach.tools.NutritionTools;
import com.kronos.chiron.coach.tools.RecoveryTools;
import com.kronos.chiron.coach.tools.WorkoutTools;
import dev.langchain4j.memory.chat.ChatMemoryProvider;
import dev.langchain4j.model.chat.ChatModel;
import dev.langchain4j.service.AiServices;
import org.springframework.beans.factory.annotation.Qualifier;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

@Configuration
public class ChironConfig {

    @Bean
    public ChironAgentRouter chironAgentRouter(@Qualifier(ModeleIaConfig.CONVERSATION) ChatModel modele,
            WorkoutTools workoutTools,
            NutritionTools nutritionTools,
            MemoryTools memoryTools,
            RecoveryTools recoveryTools,
            AdaptiveTools adaptiveTools,
            FitbitTools fitbitTools,
            AppGuideTools appGuideTools,
            AnalyseDieteTools analyseDieteTools,
            ChatMemoryProvider chatMemoryProvider,
            ConversationMemoryManager memoryManager) {

        Object[] tools = {workoutTools, nutritionTools, memoryTools, recoveryTools,
                adaptiveTools, fitbitTools, appGuideTools, analyseDieteTools};

        ChironAgent agent = AiServices.builder(ChironAgent.class)
                .chatModel(modele)
                .chatMemoryProvider(chatMemoryProvider)
                .tools(tools)
                .build();

        return new ChironAgentRouter(agent, memoryManager);
    }

    @Bean
    public ChatMemoryProvider chatMemoryProvider(ConversationMemoryManager memoryManager) {
        return memoryManager::getOrCreate;
    }
}
