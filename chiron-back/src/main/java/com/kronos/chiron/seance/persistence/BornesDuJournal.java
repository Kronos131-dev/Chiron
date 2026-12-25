package com.kronos.chiron.seance.persistence;

import java.time.LocalDateTime;

public interface BornesDuJournal {

    LocalDateTime getPremiere();

    LocalDateTime getDerniere();
}
