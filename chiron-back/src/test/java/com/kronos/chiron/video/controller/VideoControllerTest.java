package com.kronos.chiron.video.controller;

import com.kronos.chiron.core.security.AuthenticatedUserService;
import com.kronos.chiron.security.JwtService;
import com.kronos.chiron.utilisateur.model.Utilisateur;
import com.kronos.chiron.video.dto.FichierVideoDto;
import com.kronos.chiron.video.dto.EchecEnvoiVideoDto;
import com.kronos.chiron.video.dto.VideoDto;
import com.kronos.chiron.video.model.EtatVideo;
import com.kronos.chiron.video.service.VideoSerieService;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.io.TempDir;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.jackson.autoconfigure.JacksonAutoConfiguration;
import org.springframework.boot.security.autoconfigure.SecurityAutoConfiguration;
import org.springframework.boot.webmvc.test.autoconfigure.WebMvcTest;
import org.springframework.context.annotation.Import;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.security.core.userdetails.UserDetailsService;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;

import java.io.InputStream;
import java.nio.file.Files;
import java.nio.file.Path;
import java.time.LocalDateTime;
import java.util.UUID;

import static org.hamcrest.Matchers.containsString;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@Import(JacksonAutoConfiguration.class)
@WebMvcTest(value = VideoController.class, excludeAutoConfiguration = SecurityAutoConfiguration.class)
class VideoControllerTest {

    private static final UUID CLE = UUID.fromString("0f8fad5b-d9cb-469f-a165-70867728950e");
    private static final VideoDto RECUE = new VideoDto(3L, CLE, EtatVideo.RECEPTION, 1000, 400, null,
            LocalDateTime.of(2026, 12, 27, 10, 0), null);

    @TempDir
    private Path dossier;

    @Autowired
    private MockMvc mockMvc;

    @MockitoBean
    private AuthenticatedUserService authenticatedUserService;
    @MockitoBean
    private VideoSerieService videos;
    @MockitoBean
    private JwtService jwtService;
    @MockitoBean
    private UserDetailsService userDetailsService;

    @BeforeEach
    void setUp() {
        when(authenticatedUserService.getAuthenticatedUser()).thenReturn(Utilisateur.builder().id(7L).build());
    }

    @Test
    void ouvrir_newVideo_saysHowMuchIsAlreadyThere() throws Exception {
        when(videos.ouvrir(eq(7L), any())).thenReturn(RECUE);

        mockMvc.perform(post("/api/videos").contentType(MediaType.APPLICATION_JSON)
                .content("{\"cle\": \"" + CLE + "\", \"taille\": 1000, \"exercice\": \"Squat\", \"reps\": 5}"))
                .andExpect(status().isOk()).andExpect(jsonPath("$.recus").value(400))
                .andExpect(jsonPath("$.etat").value("RECEPTION"));
    }

    @Test
    void ouvrir_withoutKeyOrSize_isABadRequest() throws Exception {
        mockMvc.perform(post("/api/videos").contentType(MediaType.APPLICATION_JSON).content("{\"taille\": 1000}"))
                .andExpect(status().isBadRequest());
        mockMvc.perform(post("/api/videos").contentType(MediaType.APPLICATION_JSON)
                .content("{\"cle\": \"" + CLE + "\", \"taille\": 0}")).andExpect(status().isBadRequest());
    }

    @Test
    void recevoir_piece_isHandedOverAsRawBytes() throws Exception {
        when(videos.recevoir(eq(7L), eq(CLE), eq(400L), any(InputStream.class))).thenReturn(RECUE);

        mockMvc.perform(put("/api/videos/" + CLE + "/morceaux").param("debut", "400")
                .contentType(MediaType.APPLICATION_OCTET_STREAM).content(new byte[]{1, 2, 3}))
                .andExpect(status().isOk());
    }

    @Test
    void signaler_phoneFailure_isLogged() throws Exception {
        mockMvc.perform(post("/api/videos/" + CLE + "/echecs").contentType(MediaType.APPLICATION_JSON).content("""
                {"debut": 0, "statut": 0, "erreur": "HttpErrorResponse", "lecture": "NotReadableError", "essai": 1}
                """)).andExpect(status().isNoContent());

        verify(videos).signaler(7L, CLE, new EchecEnvoiVideoDto(0, 0, "HttpErrorResponse", "NotReadableError", 1));
    }

    @Test
    void signaler_textThatCouldForgeALogLine_isRefused() throws Exception {
        mockMvc.perform(post("/api/videos/" + CLE + "/echecs").contentType(MediaType.APPLICATION_JSON).content("""
                {"debut": 0, "statut": 0, "erreur": "a\\nWARN faux", "lecture": "lisible", "essai": 1}
                """)).andExpect(status().isBadRequest());
    }

    @Test
    void supprimer_answersWithoutContent() throws Exception {
        mockMvc.perform(delete("/api/videos/" + CLE)).andExpect(status().isNoContent());

        verify(videos).supprimer(7L, CLE);
    }

    // WHY: un lecteur vidéo demande la fin du fichier avant le milieu. Sans réponse partielle, Safari
    // refuse de lire et les autres ne savent pas avancer.
    @Test
    void fichier_range_answersOnlyThatPart() throws Exception {
        Path video = Files.writeString(dossier.resolve("video"), "0123456789");
        when(videos.fichier(3L, 99L, "abc")).thenReturn(new FichierVideoDto(video, "video/mp4"));

        mockMvc.perform(get("/api/videos/fichier/3").param("expire", "99").param("signature", "abc")
                .header(HttpHeaders.RANGE, "bytes=2-5"))
                .andExpect(status().isPartialContent()).andExpect(content().string("2345"))
                .andExpect(header().string(HttpHeaders.CONTENT_RANGE, "bytes 2-5/10"))
                .andExpect(header().string(HttpHeaders.CACHE_CONTROL, containsString("private")))
                .andExpect(content().contentType("video/mp4"));
    }
}
