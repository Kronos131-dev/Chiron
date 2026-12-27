package com.kronos.chiron.coach.tools;

import com.kronos.chiron.core.exceptions.ChironTechnicalException;
import com.kronos.chiron.coach.dto.ActionDto;
import com.kronos.chiron.coach.model.Origine;
import com.kronos.chiron.coach.service.ActionCoachService;
import com.kronos.chiron.coach.tools.Acces.Nature;
import com.kronos.chiron.coach.tools.Resultat.Vue;
import dev.langchain4j.agent.tool.Tool;
import dev.langchain4j.agent.tool.ToolExecutionRequest;
import dev.langchain4j.agent.tool.ToolSpecification;
import dev.langchain4j.agent.tool.ToolSpecifications;
import dev.langchain4j.exception.ToolArgumentsException;
import dev.langchain4j.exception.ToolExecutionException;
import dev.langchain4j.invocation.InvocationContext;
import dev.langchain4j.service.tool.DefaultToolExecutor;
import dev.langchain4j.service.tool.ToolExecutor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.aop.support.AopUtils;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Component;
import org.springframework.transaction.PlatformTransactionManager;
import org.springframework.transaction.support.TransactionTemplate;
import org.springframework.web.ErrorResponseException;
import tools.jackson.core.JacksonException;
import tools.jackson.databind.json.JsonMapper;

import java.lang.reflect.Method;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.util.HexFormat;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.Set;
import java.util.SortedMap;
import java.util.TreeMap;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.locks.ReentrantLock;

@Component
@Slf4j
public class CatalogueOutils {

    private static final int TEXTE_MAX_COACH = 12_000;
    private static final int TEXTE_MAX_ASSISTANT = 60_000;
    private static final String COUPE = "\n… Réponse coupée : réduis la période ou précise la demande.";
    private static final String ECHEC = "L'outil a échoué, rien n'a été écrit. Dis-le simplement à l'athlète.";
    private static final JsonMapper JSON = JsonMapper.builder().build();

    // WHY: l'ordre des outils fait partie de ce que le fournisseur garde en cache. L'ordre alphabétique ne
    // dépend ni de la JVM ni de l'ordre d'injection de Spring : le cache survit à un redémarrage.
    private final SortedMap<String, Outil> outils = new TreeMap<>();
    private final Map<Long, ReentrantLock> verrous = new ConcurrentHashMap<>();
    private final ActionCoachService actions;
    private final TransactionTemplate lecture;
    private final TransactionTemplate ecriture;

    public CatalogueOutils(List<Outillage> sources, ActionCoachService actions,
            PlatformTransactionManager transactions) {
        this.actions = actions;
        this.ecriture = new TransactionTemplate(transactions);
        this.lecture = new TransactionTemplate(transactions);
        this.lecture.setReadOnly(true);
        sources.forEach(this::recenser);
    }

    private void recenser(Outillage source) {
        for (Method methode : AopUtils.getTargetClass(source).getDeclaredMethods()) {
            if (!methode.isAnnotationPresent(Tool.class)) continue;
            Acces acces = methode.getAnnotation(Acces.class);
            if (acces == null) throw new ChironTechnicalException("Outil sans @Acces : " + methode.getName());
            ToolSpecification specification = ToolSpecifications.toolSpecificationFrom(methode);
            Outil outil = new Outil(specification, acces.titre(), acces.value(),
                    acces.rejouable() || !acces.value().ecrit(), Set.of(acces.pour()), executeur(source, methode));
            if (outils.putIfAbsent(specification.name(), outil) != null) {
                throw new ChironTechnicalException("Deux outils portent le nom " + specification.name());
            }
        }
    }

    // WHY: par défaut LangChain4j transforme l'exception d'un outil en réponse ordinaire, texte brut
    // compris. Le modèle croirait l'écriture faite, et lirait parfois une requête SQL.
    private static ToolExecutor executeur(Outillage source, Method methode) {
        return DefaultToolExecutor.builder().object(source).originalMethod(methode).methodToInvoke(methode)
                .wrapToolArgumentsExceptions(true).propagateToolExecutionExceptions(true).build();
    }

    public List<Outil> pour(Origine origine) {
        return outils.values().stream().filter(outil -> outil.pour().contains(origine)).toList();
    }

    public boolean ecrit(String nom) {
        Outil outil = outils.get(nom);
        return outil != null && outil.nature().ecrit();
    }

    public Issue executer(String nom, String arguments, Tour tour) {
        Outil outil = nom == null ? null : outils.get(nom);
        if (outil == null || !outil.pour().contains(tour.origine())) {
            return Issue.refusee("Outil inconnu : " + nom + ".");
        }
        long debut = System.nanoTime();
        Issue issue = outil.nature().ecrit() ? chacunSonTour(outil, arguments, tour) : lire(outil, arguments, tour);
        log.info("OUTIL nom={} origine={} erreur={} ms={}", nom, tour.origine(), issue.erreur(),
                (System.nanoTime() - debut) / 1_000_000);
        return issue;
    }

    // WHY: un assistant dont la connexion tombe renvoie l'appel alors que le premier court encore. Un
    // verrou par athlète laisse le premier finir : le second trouve alors l'action déjà notée.
    private Issue chacunSonTour(Outil outil, String arguments, Tour tour) {
        ReentrantLock verrou = verrous.computeIfAbsent(tour.utilisateurId(), id -> new ReentrantLock());
        verrou.lock();
        try {
            return ecriture.execute(statut -> ecrire(outil, arguments, tour));
        } catch (RuntimeException e) {
            return echec(outil, e);
        } finally {
            verrou.unlock();
        }
    }

    // WHY: les images se fabriquent une fois la transaction rendue. Découper une vidéo prend des secondes, et
    // une connexion à la base gardée tout ce temps manquerait aux autres.
    private Issue lire(Outil outil, String arguments, Tour tour) {
        try {
            Resultat resultat = lecture.execute(statut -> appeler(outil, arguments, tour));
            if (resultat.vue() == null) return new Issue(abreger(resultat.texte(), tour), null, false);
            Vue vue = resultat.vue().get();
            return new Issue(abreger(resultat.texte() + "\n" + vue.legende(), tour), null, false, vue.images());
        } catch (RuntimeException e) {
            return echec(outil, e);
        }
    }

    private Issue ecrire(Outil outil, String arguments, Tour tour) {
        String empreinte = empreinte(outil.nom(), arguments);
        Optional<ActionDto> dejaFaite = actions.dejaFaite(tour, empreinte);
        if (dejaFaite.isPresent()) {
            return new Issue("Déjà fait à l'instant (action #" + dejaFaite.get().id()
                    + ") : rien n'a été écrit une seconde fois.", null, false);
        }
        Resultat resultat = appeler(outil, arguments, tour);
        if (resultat.annulee() != null) return new Issue(resultat.texte(), resultat.annulee(), false);
        if (resultat.carte() == null) return new Issue(resultat.texte(), null, false);
        ActionDto action = actions.noter(tour, outil.nom(), empreinte, resultat);
        String suite = "\n[action #" + action.id() + (action.annulable() ? ", annulable" : ", définitive") + "]";
        return new Issue(abreger(resultat.texte(), tour) + suite, action, false);
    }

    private static Resultat appeler(Outil outil, String arguments, Tour tour) {
        ToolExecutionRequest demande = ToolExecutionRequest.builder().id(outil.nom()).name(outil.nom())
                .arguments(arguments).build();
        InvocationContext contexte = InvocationContext.builder().chatMemoryId(tour).build();
        return (Resultat) outil.executeur().executeWithContext(demande, contexte).result();
    }

    // WHY: le détail d'une erreur voulue (ErrorFactory) aide le modèle à se corriger. Celui d'une exception
    // imprévue peut citer une donnée interne : il reste dans nos journaux.
    private static Issue echec(Outil outil, RuntimeException e) {
        Throwable cause = e instanceof ToolExecutionException && e.getCause() != null ? e.getCause() : e;
        if (e instanceof ToolArgumentsException) {
            log.info("OUTIL_ARGUMENTS nom={} detail={}", outil.nom(), e.getMessage());
            return Issue.refusee("Paramètres illisibles, rien n'a été fait. Respecte le schéma de l'outil : types, "
                    + "valeurs permises, champs obligatoires.");
        }
        if (cause instanceof ErrorResponseException voulue && voulue.getStatusCode().is4xxClientError()) {
            return Issue.refusee(voulue.getBody().getDetail());
        }
        if (cause instanceof ErrorResponseException voulue
                && voulue.getStatusCode().value() == HttpStatus.SERVICE_UNAVAILABLE.value()) {
            log.warn("OUTIL_INDISPONIBLE nom={}", outil.nom(), cause);
            return Issue.refusee(voulue.getBody().getDetail());
        }
        log.error("OUTIL_ECHEC nom={}", outil.nom(), cause);
        return Issue.refusee(ECHEC);
    }

    private static String abreger(String texte, Tour tour) {
        int max = tour.origine() == Origine.COACH ? TEXTE_MAX_COACH : TEXTE_MAX_ASSISTANT;
        return texte.length() > max ? texte.substring(0, max) + COUPE : texte;
    }

    private static String empreinte(String nom, String arguments) {
        try {
            byte[] hachage = MessageDigest.getInstance("SHA-256")
                    .digest((nom + "|" + sansMiseEnForme(arguments)).getBytes(StandardCharsets.UTF_8));
            return HexFormat.of().formatHex(hachage);
        } catch (NoSuchAlgorithmException e) {
            throw new ChironTechnicalException("SHA-256 est toujours fourni par la JVM", e);
        }
    }

    private static String sansMiseEnForme(String arguments) {
        if (arguments == null) return "";
        try {
            return JSON.readTree(arguments).toString();
        } catch (JacksonException e) {
            return arguments;
        }
    }

    public record Outil(ToolSpecification specification, String titre, Nature nature, boolean rejouable,
            Set<Origine> pour, ToolExecutor executeur) {

        public String nom() {
            return specification.name();
        }
    }

    public record Issue(String texte, ActionDto action, boolean erreur, List<byte[]> images) {

        public Issue(String texte, ActionDto action, boolean erreur) {
            this(texte, action, erreur, List.of());
        }

        static Issue refusee(String detail) {
            return new Issue(detail, null, true);
        }
    }
}
