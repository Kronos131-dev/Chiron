package com.kronos.chiron.security;

import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.dao.DataAccessException;
import org.springframework.lang.NonNull;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.security.core.userdetails.UserDetailsService;
import org.springframework.security.core.userdetails.UsernameNotFoundException;
import org.springframework.security.web.authentication.WebAuthenticationDetailsSource;
import org.springframework.stereotype.Component;
import org.springframework.transaction.TransactionException;
import org.springframework.web.filter.OncePerRequestFilter;

import java.io.IOException;

@Component
public class JwtAuthenticationFilter extends OncePerRequestFilter {

    private static final Logger log = LoggerFactory.getLogger(JwtAuthenticationFilter.class);
    private static final String CONNEXION = "/api/auth/";

    private final JwtService jwtService;
    private final UserDetailsService userDetailsService;

    public JwtAuthenticationFilter(JwtService jwtService, UserDetailsService userDetailsService) {
        this.jwtService = jwtService;
        this.userDetailsService = userDetailsService;
    }

    @Override
    protected void doFilterInternal(
            @NonNull HttpServletRequest request,
            @NonNull HttpServletResponse response,
            @NonNull FilterChain filterChain) throws ServletException, IOException {

        final String path = request.getMethod() + " " + request.getRequestURI();
        final String authHeader = request.getHeader("Authorization");
        final String jwt;
        final String username;

        if (authHeader == null || !authHeader.startsWith("Bearer ")) {
            log.debug("JWT_FILTER {} NO_BEARER (header={})", path, authHeader == null
                    ? "null"
                    : "\"" + (authHeader.length() > 20 ? authHeader.substring(0, 20) + "..." : authHeader) + "\"");
            filterChain.doFilter(request, response);
            return;
        }

        jwt = authHeader.substring(7);
        try {
            username = jwtService.extractUsername(jwt);
        } catch (Exception e) {
            log.warn("JWT_FILTER {} EXTRACT_FAILED : {}", path, e.getClass().getSimpleName() + " " + e.getMessage());
            filterChain.doFilter(request, response);
            return;
        }

        if (username != null && SecurityContextHolder.getContext().getAuthentication() == null) {
            try {
                UserDetails userDetails = this.userDetailsService.loadUserByUsername(username);

                if (jwtService.isTokenValid(jwt, userDetails)) {
                    UsernamePasswordAuthenticationToken authToken = new UsernamePasswordAuthenticationToken(
                            userDetails,
                            null,
                            userDetails.getAuthorities());
                    authToken.setDetails(
                            new WebAuthenticationDetailsSource().buildDetails(request));
                    SecurityContextHolder.getContext().setAuthentication(authToken);
                    log.debug("JWT_FILTER {} AUTH_OK user={}", path, username);
                } else {
                    log.warn("JWT_FILTER {} TOKEN_INVALID user={}", path, username);
                }
            } catch (DataAccessException | TransactionException e) {
                // WHY: sans base, on ne sait pas qui appelle. Laisser passer la demande la ferait refuser
                // par un 403, que l'application lit comme un accès interdit et non comme une panne.
                log.warn("JWT_FILTER {} BASE_INDISPONIBLE user={} : {}", path, username, e.getMessage());
                response.sendError(HttpServletResponse.SC_SERVICE_UNAVAILABLE);
                return;
            } catch (UsernameNotFoundException e) {
                log.warn("JWT_FILTER {} COMPTE_INTROUVABLE", path);
                // WHY: un compte renommé ou supprimé garde un jeton valable trente jours. L'application ne
                // propose de se reconnecter que sur un 401 : le 403 habituel la laisserait bloquée.
                if (!request.getRequestURI().startsWith(CONNEXION)) {
                    response.sendError(HttpServletResponse.SC_UNAUTHORIZED);
                    return;
                }
            } catch (Exception e) {
                log.warn("JWT_FILTER {} LOAD_USER_FAILED user={} : {}", path, username,
                        e.getClass().getSimpleName() + " " + e.getMessage());
            }
        }

        filterChain.doFilter(request, response);
    }
}
