package com.kronos.chiron.push.service.impl;

import com.kronos.chiron.core.exceptions.ErrorFactory;
import com.kronos.chiron.push.dto.PushSubscriptionRequestDto;
import com.kronos.chiron.push.model.PushSubscription;
import com.kronos.chiron.push.persistence.PushSubscriptionRepository;
import com.kronos.chiron.push.service.PushSubscriptionService;
import com.kronos.chiron.utilisateur.model.Role;
import com.kronos.chiron.utilisateur.model.Utilisateur;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.net.URI;
import java.util.List;
import java.util.Set;

@Service
@RequiredArgsConstructor
public class PushSubscriptionServiceImpl implements PushSubscriptionService {

    // WHY: le serveur appelle lui-même cette adresse, que le navigateur fournit. Sans cette liste, un compte
    // pourrait lui faire appeler n'importe quelle machine, y compris de son réseau interne.
    private static final Set<String> SERVICES = Set.of("fcm.googleapis.com", "jmt17.google.com",
            "updates.push.services.mozilla.com", "web.push.apple.com");
    private static final List<String> DOMAINES = List.of(".push.apple.com", ".push.services.mozilla.com",
            ".notify.windows.com");

    private final PushSubscriptionRepository pushSubscriptionRepository;

    @Override
    @Transactional
    public void enregistrer(Utilisateur utilisateur, PushSubscriptionRequestDto request) {
        verifier(request);
        PushSubscription abonnement = pushSubscriptionRepository.findByEndpoint(request.endpoint())
                .orElseGet(() -> PushSubscription.builder().endpoint(request.endpoint()).build());
        abonnement.setUtilisateur(utilisateur);
        abonnement.setCleP256dh(request.keys().p256dh());
        abonnement.setCleAuth(request.keys().auth());
        abonnement.setBilanHebdo(true);
        abonnement.setLangue("en".equals(request.langue()) ? "en" : "fr");
        pushSubscriptionRepository.save(abonnement);
    }

    @Override
    @Transactional
    public void desabonner(Utilisateur utilisateur, String endpoint) {
        pushSubscriptionRepository.deleteByUtilisateurAndEndpoint(utilisateur, endpoint);
    }

    @Override
    @Transactional(readOnly = true)
    public List<String> adresses(Utilisateur utilisateur) {
        return pushSubscriptionRepository.findByUtilisateurAndBilanHebdoTrue(utilisateur).stream()
                .map(PushSubscription::getEndpoint).toList();
    }

    @Override
    @Transactional(readOnly = true)
    public List<PushSubscription> pourLeBilanHebdo() {
        return pushSubscriptionRepository.findByBilanHebdoTrue();
    }

    @Override
    @Transactional(readOnly = true)
    public List<PushSubscription> desAdministrateurs() {
        return pushSubscriptionRepository.findByBilanHebdoTrueAndUtilisateurRole(Role.ADMIN);
    }

    private void verifier(PushSubscriptionRequestDto request) {
        if (request.keys() == null || !estUnServiceDeNotification(request.endpoint())) {
            throw ErrorFactory.badRequest("Cet appareil ne fournit pas une adresse de notification reconnue.");
        }
    }

    private static boolean estUnServiceDeNotification(String adresse) {
        try {
            URI uri = URI.create(adresse == null ? "" : adresse);
            String hote = uri.getHost();
            return "https".equals(uri.getScheme()) && uri.getPort() == -1 && uri.getUserInfo() == null && hote != null
                    && (SERVICES.contains(hote) || DOMAINES.stream().anyMatch(hote::endsWith));
        } catch (IllegalArgumentException e) {
            return false;
        }
    }
}
