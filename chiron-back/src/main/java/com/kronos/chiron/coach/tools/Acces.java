package com.kronos.chiron.coach.tools;

import com.kronos.chiron.coach.model.Origine;

import java.lang.annotation.ElementType;
import java.lang.annotation.Retention;
import java.lang.annotation.RetentionPolicy;
import java.lang.annotation.Target;

@Retention(RetentionPolicy.RUNTIME)
@Target(ElementType.METHOD)
public @interface Acces {

    Nature value();

    String titre();

    boolean rejouable() default false;

    Origine[] pour() default {Origine.COACH, Origine.ASSISTANT};

    enum Nature {
        LECTURE, ECRITURE, DESTRUCTION;

        public boolean ecrit() {
            return this != LECTURE;
        }
    }
}
