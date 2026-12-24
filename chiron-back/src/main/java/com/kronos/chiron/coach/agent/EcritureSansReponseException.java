package com.kronos.chiron.coach.agent;

public class EcritureSansReponseException extends AiUnavailableException {

    public EcritureSansReponseException(Throwable cause) {
        super("Le coach a écrit dans tes données, mais sa réponse s'est perdue.", cause);
    }
}
