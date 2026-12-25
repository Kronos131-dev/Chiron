package com.kronos.chiron.core.configuration;

import org.springframework.boot.web.servlet.FilterRegistrationBean;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.web.filter.ShallowEtagHeaderFilter;

@Configuration
public class EmpreinteDesFiches {

    // WHY: Tomcat ne compresse jamais une réponse qui porte une empreinte forte. Faible, elle laisse
    // passer la compression et évite toujours de renvoyer un catalogue que le téléphone a déjà.
    @Bean
    FilterRegistrationBean<ShallowEtagHeaderFilter> empreinteDuCatalogue() {
        ShallowEtagHeaderFilter filtre = new ShallowEtagHeaderFilter();
        filtre.setWriteWeakETag(true);
        FilterRegistrationBean<ShallowEtagHeaderFilter> enregistrement = new FilterRegistrationBean<>(filtre);
        enregistrement.addUrlPatterns("/api/exercices/catalogue", "/api/exercices/fiches");
        return enregistrement;
    }
}
