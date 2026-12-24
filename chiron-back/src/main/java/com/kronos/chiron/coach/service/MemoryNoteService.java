package com.kronos.chiron.coach.service;

import com.kronos.chiron.coach.model.ChironMemoryNote;
import com.kronos.chiron.coach.model.MemoryNoteType;
import com.kronos.chiron.utilisateur.model.Utilisateur;

import java.util.List;
import java.util.Optional;

public interface MemoryNoteService {

    ChironMemoryNote save(Utilisateur user, MemoryNoteType type, String content);

    List<ChironMemoryNote> getRecent(Utilisateur user, int limit);

    List<ChironMemoryNote> getByType(Utilisateur user, MemoryNoteType type);

    Optional<ChironMemoryNote> trouver(Utilisateur user, Long id);

    boolean delete(Utilisateur user, Long id);
}
