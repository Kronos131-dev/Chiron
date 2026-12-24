package com.kronos.chiron.stats.service;

import com.kronos.chiron.stats.dto.BilanHebdoDto;
import com.kronos.chiron.stats.dto.BilanHebdoDto.Record;

import java.util.ArrayList;
import java.util.List;

// WHY: une notification s'affiche sur un écran verrouillé, à la vue de tous. Ni poids, ni sommeil, ni
// calories ici.
record AnnonceDuBilan(String titre, String corps) {

    static AnnonceDuBilan de(BilanHebdoDto semaine, String langue) {
        return "en".equals(langue) ? enAnglais(semaine) : enFrancais(semaine);
    }

    private static AnnonceDuBilan enFrancais(BilanHebdoDto semaine) {
        List<String> faits = new ArrayList<>();
        int seances = semaine.entrainement().seances();
        faits.add(seances == 0 ? "Aucune séance" : compte(seances, "séance", "séances"));
        List<Record> records = semaine.entrainement().records();
        if (!records.isEmpty()) faits.add(compte(records.size(), "record", "records") + " : " + noms(records));
        if (semaine.nutrition().joursNotes() > 0) {
            faits.add(compte(semaine.nutrition().joursNotes(), "jour de repas noté", "jours de repas notés"));
        }
        return new AnnonceDuBilan("Ton bilan de la semaine", String.join(". ", faits) + ".");
    }

    private static AnnonceDuBilan enAnglais(BilanHebdoDto semaine) {
        List<String> faits = new ArrayList<>();
        int seances = semaine.entrainement().seances();
        faits.add(seances == 0 ? "No session" : compte(seances, "session", "sessions"));
        List<Record> records = semaine.entrainement().records();
        if (!records.isEmpty()) faits.add(compte(records.size(), "record", "records") + ": " + noms(records));
        if (semaine.nutrition().joursNotes() > 0) {
            faits.add(compte(semaine.nutrition().joursNotes(), "day of meals logged", "days of meals logged"));
        }
        return new AnnonceDuBilan("Your week in review", String.join(". ", faits) + ".");
    }

    private static String compte(int nombre, String singulier, String pluriel) {
        return nombre + " " + (nombre > 1 ? pluriel : singulier);
    }

    private static String noms(List<Record> records) {
        String premiers = String.join(", ", records.stream().limit(2).map(Record::exercice).toList());
        return records.size() > 2 ? premiers + "…" : premiers;
    }
}
