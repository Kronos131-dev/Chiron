package com.kronos.chiron.core.security;

import java.util.function.Supplier;

// WHY: sur un téléphone où le site est installé, Chrome ouvre l'adresse de retour de Google, s'aperçoit
// qu'elle appartient au site et la rouvre là-bas. Le même retour arrive donc deux fois, parfois en même
// temps, alors que Google n'accepte son code qu'une fois. Le second attend et reçoit la réponse du
// premier ; sans cela l'athlète lisait « connexion expirée » à chaque essai.
public class ReponseUnique<T> {

    private T reponse;

    public synchronized T obtenir(Supplier<T> premierPassage) {
        if (reponse == null) {
            reponse = premierPassage.get();
        }
        return reponse;
    }
}
