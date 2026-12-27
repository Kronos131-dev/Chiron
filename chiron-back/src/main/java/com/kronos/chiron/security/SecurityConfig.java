package com.kronos.chiron.security;

import jakarta.servlet.DispatcherType;
import lombok.RequiredArgsConstructor;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.security.authentication.AuthenticationProvider;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.annotation.web.configuration.EnableWebSecurity;
import org.springframework.security.config.annotation.web.configurers.AbstractHttpConfigurer;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.authentication.UsernamePasswordAuthenticationFilter;
import org.springframework.web.cors.CorsConfiguration;
import org.springframework.web.cors.CorsConfigurationSource;
import org.springframework.web.cors.UrlBasedCorsConfigurationSource;
import org.springframework.http.HttpMethod;
import java.time.Duration;
import java.util.List;

@Configuration
@EnableWebSecurity
@RequiredArgsConstructor
public class SecurityConfig {

    private final JwtAuthenticationFilter jwtAuthFilter;
    private final AuthenticationProvider authenticationProvider;

    @Bean
    public CorsConfigurationSource corsConfigurationSource() {
        CorsConfiguration configuration = new CorsConfiguration();

        configuration.setAllowedOrigins(List.of(
                "http://localhost:4200",
                "http://localhost:9090",
                "http://46.224.227.209",
                "https://chiron-sanctuaire.fr",
                "https://www.chiron-sanctuaire.fr",
                "https://olympus.chiron-sanctuaire.fr",
                "https://localhost",
                "http://localhost",
                "capacitor://localhost"));

        configuration.setAllowedMethods(List.of("GET", "POST", "PUT", "DELETE", "OPTIONS", "PATCH"));
        configuration.setAllowedHeaders(List.of("*"));
        configuration.setAllowCredentials(true);
        // WHY: l'application Android vit sur https://localhost et demande donc l'autorisation avant
        // chaque adresse. Deux heures est le plafond de Chrome : au-delà il rabote, en deçà chaque
        // écran paie un aller-retour de plus.
        configuration.setMaxAge(Duration.ofHours(2));

        UrlBasedCorsConfigurationSource source = new UrlBasedCorsConfigurationSource();
        source.registerCorsConfiguration("/**", configuration);
        return source;
    }

    @Bean
    public SecurityFilterChain securityFilterChain(HttpSecurity http) throws Exception {
        http
                .cors(cors -> cors.configurationSource(corsConfigurationSource()))
                .csrf(AbstractHttpConfigurer::disable)
                .authorizeHttpRequests(auth -> auth
                        // WHY: une réponse au fil de l'eau repasse par les filtres quand elle se termine,
                        // sans le jeton. La demande a déjà été autorisée à l'aller.
                        .dispatcherTypeMatchers(DispatcherType.ASYNC).permitAll()
                        .requestMatchers(HttpMethod.OPTIONS, "/**").permitAll()
                        .requestMatchers(
                                // WHY: Spring forwarde toute erreur (404/500/…) vers /error ;
                                // sans cette règle, la moindre erreur applicative est masquée
                                // par un 403.
                                "/error",
                                "/api/auth/**",
                                "/api/images/**",
                                "/images/**",
                                "/api/exercices/*/image/*",
                                "/actuator/health",
                                "/.well-known/oauth-protected-resource/**",
                                "/.well-known/oauth-authorization-server",
                                "/api/mcp",
                                "/api/mcp/oauth/inscription",
                                "/api/mcp/oauth/jeton",
                                "/api/mcp/oauth/revocation",
                                "/v3/api-docs/**",
                                "/swagger-ui/**",
                                "/swagger-ui.html")
                        .permitAll()
                        .requestMatchers(HttpMethod.GET, "/api/fitbit/callback").permitAll()
                        // WHY: une balise vidéo ne sait pas joindre le jeton, ni un assistant à qui l'on donne
                        // l'adresse. C'est la signature du lien qui ouvre, pour une heure.
                        .requestMatchers(HttpMethod.GET, "/api/videos/fichier/*").permitAll()
                        .requestMatchers(HttpMethod.POST, "/api/exercices/import").hasRole("ADMIN")
                        .anyRequest().authenticated())
                .sessionManagement(session -> session
                        .sessionCreationPolicy(SessionCreationPolicy.STATELESS))
                .authenticationProvider(authenticationProvider)
                .addFilterBefore(jwtAuthFilter, UsernamePasswordAuthenticationFilter.class);

        return http.build();
    }
}
