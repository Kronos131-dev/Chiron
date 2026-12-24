package com.kronos.chiron.coach.persistence;

import com.kronos.chiron.coach.model.AgentType;
import com.kronos.chiron.coach.model.Conversation;
import com.kronos.chiron.utilisateur.model.Utilisateur;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.Optional;

public interface ConversationRepository extends JpaRepository<Conversation, Long> {

    List<Conversation> findByUtilisateurAndAgentOrderByUpdatedAtDesc(Utilisateur utilisateur, AgentType agent);

    Optional<Conversation> findByIdAndUtilisateurAndAgent(Long id, Utilisateur utilisateur, AgentType agent);

    @Modifying
    @Transactional
    @Query("UPDATE Conversation c SET c.resume = :resume, c.resumeJusqua = :jusqua WHERE c.id = :id")
    void resumer(@Param("id") Long id, @Param("resume") String resume, @Param("jusqua") long jusqua);
}
