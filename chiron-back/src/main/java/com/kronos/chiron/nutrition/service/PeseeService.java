package com.kronos.chiron.nutrition.service;

import com.kronos.chiron.nutrition.dto.PeseeDto;
import java.time.LocalDate;
import java.util.List;

public interface PeseeService {

    List<PeseeDto> entre(String username, LocalDate debut, LocalDate fin);

    PeseeDto peser(String username, PeseeDto pesee);

    void supprimer(String username, LocalDate jour);
}
