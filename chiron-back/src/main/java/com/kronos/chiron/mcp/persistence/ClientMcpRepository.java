package com.kronos.chiron.mcp.persistence;

import com.kronos.chiron.mcp.model.ClientMcp;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import java.time.LocalDateTime;

public interface ClientMcpRepository extends JpaRepository<ClientMcp, String> {

    @Modifying
    @Query("DELETE FROM ClientMcp c WHERE c.creeLe < :avant "
            + "AND NOT EXISTS (SELECT 1 FROM AccesMcp a WHERE a.client = c)")
    void oublierLesInutilises(LocalDateTime avant);
}
