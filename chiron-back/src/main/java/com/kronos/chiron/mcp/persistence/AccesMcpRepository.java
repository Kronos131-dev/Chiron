package com.kronos.chiron.mcp.persistence;

import com.kronos.chiron.mcp.model.AccesMcp;
import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import java.util.List;
import java.util.Optional;

public interface AccesMcpRepository extends JpaRepository<AccesMcp, Long> {

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    Optional<AccesMcp> findByCodeHash(String codeHash);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    Optional<AccesMcp> findByRenouvellementHash(String renouvellementHash);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    Optional<AccesMcp> findByRenouvellementPrecedentHash(String renouvellementPrecedentHash);

    Optional<AccesMcp> findByAccesHash(String accesHash);

    List<AccesMcp> findByUtilisateurUsernameAndRenouvellementHashNotNullOrderByCreeLeDesc(String username);

    Optional<AccesMcp> findByIdAndUtilisateurUsername(Long id, String username);
}
