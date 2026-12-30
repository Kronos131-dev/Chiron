package com.kronos.chiron.seance.persistence;

import com.kronos.chiron.seance.model.SeanceTelephone;
import org.springframework.data.jpa.repository.JpaRepository;

public interface SeanceTelephoneRepository extends JpaRepository<SeanceTelephone, Long> {
}
