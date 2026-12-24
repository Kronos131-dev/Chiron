package com.kronos.chiron.course.service;

import com.kronos.chiron.course.dto.CommandeVoixDto;

public interface CommandeCourseService {

    CommandeVoixDto interpreter(Long utilisateurId, String phrase);
}
