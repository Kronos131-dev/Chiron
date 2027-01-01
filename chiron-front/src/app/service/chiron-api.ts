import { Injectable } from '@angular/core';
import { HttpClient, HttpEvent, HttpEventType, HttpHeaders } from '@angular/common/http';
import { Observable, map, mergeMap } from 'rxjs';
import { ComparaisonHebdo } from '../shared/bilan-hebdo';
import { ActionCoach, DemandeAuCoach, EvenementCoach, LecteurDeFlux } from '../shared/discussion';
import {
  AjoutRepas,
  RepasDecrit,
  RepasNote,
  Aliment,
  AlimentRecent,
  BilanDuJour,
  ImportOlympus,
  Journee,
  LigneAnalysee,
  LigneRepas,
  Macros,
  MomentRepas,
  NouvelAliment,
  Nutriment,
  ObjectifNutrition,
  ObjectifNutritionSaisi,
  Pesee,
  Recette,
  RecetteSaisie,
  RepasAjoute,
  RepasPrevu,
  RepasPrevuSaisi,
} from '../shared/nutrition';
import { ReposPrefs } from '../shared/repos';
import type { Statue } from '../shared/statue';
import { environment } from '../../environments/environment';
import { deMemoireDabord, memoireSiCaTraine, sansMemoire } from './memoire.interceptor';

interface StatueDto {
  statue: 'ACHILLE' | 'ATALANTE';
}

const enStatue = ({ statue }: StatueDto): Statue =>
  statue === 'ATALANTE' ? 'atalante' : 'achille';

export interface CoursePointDto {
  lat: number;
  lon: number;
  t: number;
  alt: number | null;
  // WHY: drapeau de reprise, lu par le serveur : le segment qui atteint ce point a été
  // parcouru pendant une pause et ne compte ni en distance, ni en durée, ni dans les splits.
  coupure?: boolean;
}

export interface CourseSplitDto {
  kilometre: number;
  dureeS: number;
  allureKmh: number;
}

export interface CourseTraceDto {
  id: number;
  distanceM: number;
  dureeS: number;
  allureMoyenneKmh: number;
  denivelePositifM: number;
  objectifDistanceM: number | null;
  objectifDureeS: number | null;
  splits: CourseSplitDto[];
  points: CoursePointDto[];
}

export interface ExerciceDefinitionDto {
  id: number;
  nomFr: string | null;
  nomEn: string;
  imageUrl: string | null;
  imageUrl2: string | null;
  musclePrincipal: string | null;
  musclesSecondaires: string[];
  typeEquipement: string | null;
  difficulte: string | null;
  descriptionFr: string | null;
  descriptionEn: string | null;
  cardioType: string | null;
  wodType: string | null;
  mouvement?: string | null;
  unilateral?: boolean;
  charges?: number;
  resumeFr?: string | null;
  resumeEn?: string | null;
  miseEnPlaceFr?: string | null;
  miseEnPlaceEn?: string | null;
  erreursFr?: string | null;
  erreursEn?: string | null;
  alias?: string[];
}

export interface JournalDuMois {
  mois: string;
  premierMois: string | null;
  seances: any[];
}

export interface PassagePrecedent {
  quand: string;
  exercice: ExerciceEnregistre;
  chargeMax: number;
  meilleur1Rm: number;
  repsSansCharge?: number;
  salleId?: number | null;
  parSalle?: PassagePrecedent[] | null;
  mieux?: MeilleureSerie | null;
}

export interface MeilleureSerie {
  poids: number;
  reps: number;
  charges: number;
  unilateral: boolean;
  quand: string;
  salleId: number | null;
}

export interface ExerciceDeSalle {
  definitionId: number;
  repere: string | null;
}

export interface Salle {
  id: number;
  nom: string;
  exercices: ExerciceDeSalle[];
  seances: number;
  derniereFois: string | null;
}

export interface MesSalles {
  salles: Salle[];
  seancesSansSalle: number;
  habituelle: number | null;
}

export interface ExerciceEnregistre {
  id: number;
  nom: string;
  commentaire: string | null;
  exerciceDefinitionId: number | null;
  series: SerieEnregistree[] | null;
  blockId: number | null;
  blockType: string | null;
  cardioType: string | null;
  wodType: string | null;
  unilateral: boolean;
  charges?: number;
}

export interface SerieEnregistree {
  poids: number | null;
  reps: number | null;
  commentaire: string | null;
  degressifs: { poids: number; reps: number }[] | null;
  dureeMin: number | null;
  distanceM: number | null;
  allureKmh: number | null;
  pentePct: number | null;
  calories: number | null;
  courseTraceId: number | null;
  id?: number | null;
  videoCle?: string | null;
}

export type EtatVideo = 'RECEPTION' | 'PRETE' | 'ILLISIBLE' | 'EFFACEE';

export interface VideoDto {
  id: number;
  cle: string;
  etat: EtatVideo;
  taille: number;
  recus: number;
  dureeMs: number | null;
  creeLe: string;
  lien: string | null;
}

export interface EchecEnvoiVideoDto {
  debut: number;
  statut: number;
  erreur: string;
  lecture: string;
  essai: number;
}

export interface OuvertureVideoDto {
  cle: string;
  taille: number;
  exercice: string;
  definitionId: number | null;
  poids: number | null;
  reps: number | null;
}

export type TypeActionSeance =
  | 'AJOUTER_EXERCICE'
  | 'AJOUTER_SERIES'
  | 'CORRIGER_SERIE'
  | 'LIER'
  | 'DELIER'
  | 'RETIRER_EXERCICE'
  | 'RETIRER_SERIE';

export interface ActionSeance {
  type: TypeActionSeance;
  cible: number | null;
  avec: number | null;
  lien: 'SUPERSET' | 'BISET' | null;
  definitionId: number | null;
  nom: string;
  serie: number | null;
  nombre: number | null;
  poids: number | null;
  reps: number | null;
  faite: boolean;
  douteux: boolean;
}

export interface SeanceDictee {
  phrase: string;
  courant: number | null;
  exercices: {
    nom: string;
    blockId: number | null;
    blockType: string | null;
    series: { poids: number | null; reps: number | null; faite: boolean }[];
    definitionId: number | null;
  }[];
  conseil: string | null;
  langue: string;
  salleId: number | null;
}

export interface MachineReconnue {
  machine: string | null;
  exercices: number[];
}

export interface SeanceSuivie {
  cle: string;
  titre: string;
  commenceeLe: string | null;
  salleId: number | null;
  courant: number | null;
  exercices: {
    id: string;
    nom: string;
    definitionId: number | null;
    blockId: number | null;
    blockType: string | null;
    unilateral: boolean;
    charges: number | null;
    sansCharge: boolean;
    series: { id: string; poids: number | null; reps: number | null; faite: boolean }[];
  }[];
}

export interface OrdreSeance {
  id: number;
  actions: ActionSeance[];
  reperes: { id: string; series: string[] }[];
}

export interface CommandeComprise {
  question: boolean;
  reponse: string | null;
  actions: ActionSeance[];
}

export interface ExerciceCatalogue {
  id: number;
  nomFr: string | null;
  nomEn: string;
  alias: string[];
  musclePrincipal: string | null;
  musclesSecondaires: string[];
  typeEquipement: string | null;
  mouvement: string | null;
  difficulte: string | null;
  unilateral: boolean;
  charges?: number;
  photo: boolean;
  cardioType: string | null;
  wodType: string | null;
  famille?: string | null;
  varianteDe?: number | null;
  optionFr?: string | null;
  optionEn?: string | null;
}

export interface ExercicePratique {
  definitionId: number;
  fois: number;
}

/** Résumé d'une conversation pour le menu d'historique. */
export interface ConversationSummary {
  id: number;
  titre: string | null;
  updatedAt: string;
}

/** Un message persisté d'une conversation (role = 'USER' | 'AI'). */
export interface ConversationMessageDto {
  role: 'USER' | 'AI';
  content: string;
  actions: ActionCoach[];
}

/**
 * Interface defining the structure of an aggregated exercise performance summary.
 */
export interface Exercise {
  nom: string;
  series: number;
  repsMoyennes: number;
  chargeMax: number;
}

/**
 * Core API service handling all HTTP communication with the Chiron backend.
 */
@Injectable({
  providedIn: 'root',
})
export class ChironApi {
  private apiUrl = environment.apiUrl;
  private readonly nutrition = `${this.apiUrl}/nutrition`;
  private readonly salles = `${this.apiUrl}/salles`;

  /**
   * Initializes the API service.
   *
   * @param http The Angular HttpClient instance used for requests.
   */
  constructor(private http: HttpClient) {}

  /**
   * Constructs the full URL for retrieving a specific image resource.
   *
   * @param iconName The filename of the requested icon/image.
   * @return The complete absolute URL.
   */
  getImageUrl(iconName: string): string {
    return `${this.apiUrl}/images/${encodeURIComponent(iconName)}`;
  }

  parlerAuCoach(demande: DemandeAuCoach): Observable<EvenementCoach> {
    const lecteur = new LecteurDeFlux();
    return this.http
      .post(`${this.apiUrl}/chat/flux`, demande, {
        observe: 'events',
        reportProgress: true,
        responseType: 'text',
      })
      .pipe(mergeMap((evenement) => lecteur.lire(texteRecu(evenement))));
  }

  arreterLeCoach(cle: string): Observable<void> {
    return this.http.delete<void>(`${this.apiUrl}/chat/flux/${cle}`);
  }

  annulerAction(id: number): Observable<ActionCoach> {
    return this.http.post<ActionCoach>(`${this.apiUrl}/coach/actions/${id}/annulation`, null);
  }

  /** Liste les conversations de l'utilisateur, de la plus récente à la plus ancienne. */
  listConversations(): Observable<ConversationSummary[]> {
    return this.http.get<ConversationSummary[]>(`${this.apiUrl}/conversations`);
  }

  /** Récupère les messages d'une conversation (pour la recharger). */
  getConversationMessages(id: number): Observable<ConversationMessageDto[]> {
    return this.http.get<ConversationMessageDto[]>(`${this.apiUrl}/conversations/${id}/messages`);
  }

  /** Supprime une conversation. */
  deleteConversation(id: number): Observable<void> {
    return this.http.delete<void>(`${this.apiUrl}/conversations/${id}`);
  }

  /**
   * Retrieves the summary of the user's workout for the current day.
   *
   * @return An Observable emitting an array of performed exercises.
   */
  getTodaySession(): Observable<Exercise[]> {
    return this.http.get<Exercise[]>(`${this.apiUrl}/journal/today`);
  }

  /**
   * Fetches the complete workout history for a given user.
   *
   * @param username The target user's username.
   * @return An Observable emitting the list of historical workout sessions.
   */
  getHistorique(username: string) {
    return this.http.get<any[]>(
      `${this.apiUrl}/journal/historique?username=${encodeURIComponent(username)}`,
      deMemoireDabord(),
    );
  }

  getJournalDuMois(mois?: string): Observable<JournalDuMois> {
    const choix = mois ? `?mois=${mois}` : '';
    return this.http.get<JournalDuMois>(`${this.apiUrl}/journal/mois${choix}`, deMemoireDabord());
  }

  getPassagePrecedent(definitionId: number): Observable<PassagePrecedent | null> {
    return this.http.get<PassagePrecedent | null>(
      this.adresseDuPassage(definitionId),
      memoireSiCaTraine(),
    );
  }

  getPassageAAfficher(definitionId: number): Observable<PassagePrecedent | null> {
    return this.http.get<PassagePrecedent | null>(
      this.adresseDuPassage(definitionId),
      deMemoireDabord({ sansTrainer: true }),
    );
  }

  getSalles(): Observable<MesSalles> {
    return this.http.get<MesSalles>(this.salles, deMemoireDabord({ sansTrainer: true }));
  }

  creerSalle(nom: string): Observable<Salle> {
    return this.http.post<Salle>(this.salles, { nom });
  }

  renommerSalle(id: number, nom: string): Observable<Salle> {
    return this.http.put<Salle>(`${this.salles}/${id}`, { nom });
  }

  supprimerSalle(id: number): Observable<void> {
    return this.http.delete<void>(`${this.salles}/${id}`);
  }

  rangerExercice(id: number, definitionId: number, repere: string | null): Observable<Salle> {
    return this.http.put<Salle>(`${this.salles}/${id}/exercices/${definitionId}`, { repere });
  }

  retirerExercice(id: number, definitionId: number): Observable<Salle> {
    return this.http.delete<Salle>(`${this.salles}/${id}/exercices/${definitionId}`);
  }

  rattacherLesAnciennesSeances(id: number): Observable<Salle> {
    return this.http.post<Salle>(`${this.salles}/${id}/anciennes-seances`, null);
  }

  situerLaSeance(seanceId: number, salleId: number | null): Observable<void> {
    return this.http.put<void>(`${this.salles}/seances/${seanceId}`, { salleId });
  }

  getPratiques(): Observable<ExercicePratique[]> {
    return this.http.get<ExercicePratique[]>(
      `${this.apiUrl}/journal/pratiques`,
      deMemoireDabord({ sansTrainer: true }),
    );
  }

  private adresseDuPassage(definitionId: number): string {
    return `${this.apiUrl}/journal/passage-precedent?definitionId=${definitionId}`;
  }

  getLastPerformance(username: string, definitionId: number) {
    return this.http.get<any>(
      `${this.apiUrl}/journal/last-performance?username=${encodeURIComponent(username)}&definitionId=${definitionId}`,
    );
  }

  /**
   * Retrieves all workout programs (templates) belonging to a user.
   *
   * @param username The target user's username.
   * @return An Observable emitting the list of workout programs.
   */
  getProgrammes(username: string) {
    return this.http.get<any[]>(
      `${this.apiUrl}/programmes?username=${encodeURIComponent(username)}`,
    );
  }

  getPropositions(): Observable<PropositionSeance[]> {
    return this.http.get<PropositionSeance[]>(
      `${this.apiUrl}/programmes/propositions`,
      deMemoireDabord(),
    );
  }

  getSeancesPreparees(): Observable<PropositionSeance[]> {
    return this.http.get<PropositionSeance[]>(
      `${this.apiUrl}/programmes/preparees`,
      deMemoireDabord(),
    );
  }

  /**
   * Saves a new or updated workout program for a user.
   *
   * @param username     The requesting user's username (authenticated caller).
   * @param programmeDto The data transfer object representing the program.
   * @param forUsername  Optional athlete the programme is being created for, when a coach
   *                     creates on someone else's behalf. Ignored on update.
   * @return An Observable emitting the server response confirmation.
   */
  sauvegarderProgramme(username: string, programmeDto: any, forUsername?: string) {
    let url = `${this.apiUrl}/programmes?username=${encodeURIComponent(username)}`;
    if (forUsername && forUsername !== username) {
      url += `&forUsername=${encodeURIComponent(forUsername)}`;
    }
    return this.http.post<string>(url, programmeDto, { responseType: 'text' as 'json' });
  }

  /**
   * Retrieves a specific workout program by its ID.
   *
   * @param username The requesting user's username.
   * @param id       The unique ID of the program.
   * @return An Observable emitting the detailed program data.
   */
  getProgrammeById(username: string, id: string) {
    return this.http.get<any>(this.adresseDuProgramme(username, id));
  }

  getProgrammeALancer(username: string, id: string) {
    return this.http.get<any>(this.adresseDuProgramme(username, id), memoireSiCaTraine());
  }

  private adresseDuProgramme(username: string, id: string): string {
    return `${this.apiUrl}/programmes/${id}?username=${encodeURIComponent(username)}`;
  }

  /**
   * Deletes a specific workout program.
   *
   * @param id       The unique ID of the program to delete.
   * @param username The requesting user's username.
   * @return An Observable indicating the completion of the delete request.
   */
  deleteProgramme(id: number, username: string): Observable<any> {
    return this.http.delete(
      `${this.apiUrl}/programmes/${id}?username=${encodeURIComponent(username)}`,
    );
  }

  /**
   * Persists a new manual display order for the user's programmes (drag-and-drop reorder).
   *
   * @param username   The requesting user's username.
   * @param orderedIds The programme IDs in the desired display order (first ID → top).
   * @return An Observable indicating the completion of the reorder request.
   */
  updateProgrammesOrder(username: string, orderedIds: number[]): Observable<any> {
    return this.http.put(
      `${this.apiUrl}/programmes/order?username=${encodeURIComponent(username)}`,
      orderedIds,
    );
  }

  /**
   * Fetches the detailed profile data of a specific user.
   *
   * @param username        The username of the target profile.
   * @param requestUsername The username of the user making the request.
   * @return An Observable emitting the profile data.
   */
  getProfile(username: string, requestUsername: string): Observable<any> {
    return this.http.get<any>(
      `${this.apiUrl}/profile/${encodeURIComponent(username)}?requestUsername=${encodeURIComponent(requestUsername)}`,
      deMemoireDabord(),
    );
  }

  /**
   * Retrieves the list of users displayed in the public Agora.
   *
   * @param requestUsername The username of the user making the request.
   * @return An Observable emitting the list of Agora participants.
   */
  getAgoraParticipants(requestUsername: string): Observable<Profil[]> {
    return this.http.get<Profil[]>(
      `${this.apiUrl}/agora/participants?requestUsername=${encodeURIComponent(requestUsername)}`,
    );
  }

  /**
   * Updates the public visibility state of the user's profile.
   *
   * @param username The username of the profile to update.
   * @param isPublic The desired visibility state (true for public, false for private).
   * @return An Observable indicating the completion of the update.
   */
  updateProfileVisibility(username: string, isPublic: boolean): Observable<any> {
    return this.http.put(
      `${this.apiUrl}/profile/${encodeURIComponent(username)}/visibility?isPublic=${isPublic}`,
      {},
    );
  }

  /**
   * Uploads a new avatar image to update the user's profile icon.
   *
   * @param username The target username.
   * @param formData The FormData object containing the image file.
   * @return An Observable emitting the server response confirmation.
   */
  updateProfileIcon(username: string, formData: FormData): Observable<any> {
    return this.http.post(`${this.apiUrl}/profile/${encodeURIComponent(username)}/icon`, formData);
  }

  /**
   * Creates a copy of an existing program and assigns it to the target user.
   *
   * @param progId         The ID of the program to copy.
   * @param targetUsername The username of the user receiving the copy.
   * @return An Observable emitting the server response confirmation.
   */
  copyProgrammeToMyProfile(progId: number, targetUsername: string): Observable<any> {
    return this.http.post(
      `${this.apiUrl}/programmes/${progId}/copy?targetUsername=${encodeURIComponent(targetUsername)}`,
      {},
      { responseType: 'text' as 'json' },
    );
  }

  /**
   * Designates a specific user as a coach for the requesting user.
   *
   * @param username      The requesting user assigning the coach.
   * @param coachUsername The username of the designated coach.
   * @return An Observable indicating the completion of the assignment.
   */
  addCoach(username: string, coachUsername: string): Observable<any> {
    return this.http.post(
      `${this.apiUrl}/profile/${encodeURIComponent(username)}/coach/${encodeURIComponent(coachUsername)}`,
      {},
    );
  }

  /**
   * Revokes the coaching privileges of a previously designated coach.
   *
   * @param username      The requesting user revoking the coach.
   * @param coachUsername The username of the coach being removed.
   * @return An Observable indicating the completion of the revocation.
   */
  removeCoach(username: string, coachUsername: string): Observable<any> {
    return this.http.delete(
      `${this.apiUrl}/profile/${encodeURIComponent(username)}/coach/${encodeURIComponent(coachUsername)}`,
    );
  }

  /**
   * Deletes a user profile and all associated data.
   *
   * @param username The username of the profile to delete.
   * @return An Observable indicating the completion of the deletion.
   */
  deleteProfile(username: string): Observable<any> {
    return this.http.delete(`${this.apiUrl}/profile/${encodeURIComponent(username)}`);
  }

  getPerformanceSummary(username: string): Observable<any> {
    return this.http.get<any>(`${this.apiUrl}/performance/${encodeURIComponent(username)}`);
  }

  addPerformanceRecord(
    username: string,
    dto: {
      exerciseType: string;
      poids?: number;
      nombreReps?: number;
      tempsSecondes?: number;
    },
  ): Observable<any> {
    return this.http.post<any>(
      `${this.apiUrl}/performance/${encodeURIComponent(username)}/record`,
      dto,
    );
  }

  updateBodyweight(username: string, poidsCorps: number): Observable<any> {
    return this.http.put<any>(
      `${this.apiUrl}/performance/${encodeURIComponent(username)}/bodyweight`,
      { poidsCorps },
    );
  }

  getPerformanceHistory(username: string, exerciseType: string): Observable<any[]> {
    return this.http.get<any[]>(
      `${this.apiUrl}/performance/${encodeURIComponent(username)}/history/${encodeURIComponent(exerciseType)}`,
    );
  }

  searchExercices(
    q: string,
    muscle?: string,
    equipement?: string,
    difficulte?: string,
  ): Observable<ExerciceDefinitionDto[]> {
    let url = `${this.apiUrl}/exercices?q=${encodeURIComponent(q)}`;
    if (muscle) url += `&muscle=${encodeURIComponent(muscle)}`;
    if (equipement) url += `&equipement=${encodeURIComponent(equipement)}`;
    if (difficulte) url += `&difficulte=${encodeURIComponent(difficulte)}`;
    return this.http.get<ExerciceDefinitionDto[]>(url);
  }

  getExercices(
    muscle?: string,
    equipement?: string,
    difficulte?: string,
  ): Observable<ExerciceDefinitionDto[]> {
    let url = `${this.apiUrl}/exercices?`;
    if (muscle) url += `&muscle=${encodeURIComponent(muscle)}`;
    if (equipement) url += `&equipement=${encodeURIComponent(equipement)}`;
    if (difficulte) url += `&difficulte=${encodeURIComponent(difficulte)}`;
    return this.http.get<ExerciceDefinitionDto[]>(url);
  }

  getCatalogue(): Observable<ExerciceCatalogue[]> {
    return this.http.get<ExerciceCatalogue[]>(
      `${this.apiUrl}/exercices/catalogue`,
      deMemoireDabord(),
    );
  }

  getExerciceImageUrl(id: number, index: 0 | 1 = 0, largeur?: number): string {
    const image = `${this.apiUrl}/exercices/${id}/image/${index}`;
    return largeur ? `${image}?largeur=${largeur}` : image;
  }

  getExerciceById(id: number): Observable<ExerciceDefinitionDto> {
    return this.http.get<ExerciceDefinitionDto>(this.adresseDeLaFiche(id), deMemoireDabord());
  }

  getFiches(): Observable<ExerciceDefinitionDto[]> {
    return this.http.get<ExerciceDefinitionDto[]>(`${this.apiUrl}/exercices/fiches`, sansMemoire());
  }

  adresseDeLaFiche(id: number): string {
    return `${this.apiUrl}/exercices/${id}`;
  }

  enregistrerTraceCourse(
    points: CoursePointDto[],
    objectifDistanceM: number | null,
  ): Observable<CourseTraceDto> {
    return this.http.post<CourseTraceDto>(`${this.apiUrl}/courses/traces`, {
      points,
      objectifDistanceM,
    });
  }

  getTraceCourse(id: number): Observable<CourseTraceDto> {
    return this.http.get<CourseTraceDto>(`${this.apiUrl}/courses/traces/${id}`);
  }

  ouvrirVideo(ouverture: OuvertureVideoDto): Observable<VideoDto> {
    return this.http.post<VideoDto>(`${this.apiUrl}/videos`, ouverture, sansMemoire());
  }

  signalerEchecDeVideo(cle: string, echec: EchecEnvoiVideoDto): Observable<void> {
    return this.http.post<void>(`${this.apiUrl}/videos/${cle}/echecs`, echec, sansMemoire());
  }

  // WHY: à travers le service worker d'Angular, un envoi ne dit plus où il en est. ngsw-bypass le
  // fait passer à côté.
  envoyerMorceauDeVideo(
    cle: string,
    debut: number,
    morceau: Blob,
  ): Observable<HttpEvent<VideoDto>> {
    return this.http.put<VideoDto>(`${this.apiUrl}/videos/${cle}/morceaux`, morceau, {
      ...sansMemoire(),
      headers: { 'Content-Type': 'application/octet-stream' },
      params: { debut, 'ngsw-bypass': true },
      reportProgress: true,
      observe: 'events',
    });
  }

  getVideo(cle: string): Observable<VideoDto> {
    return this.http.get<VideoDto>(`${this.apiUrl}/videos/${cle}`, sansMemoire());
  }

  supprimerVideo(cle: string): Observable<void> {
    return this.http.delete<void>(`${this.apiUrl}/videos/${cle}`);
  }

  rattacherVideo(serieId: number, cle: string): Observable<void> {
    return this.http.put<void>(`${this.apiUrl}/journal/series/${serieId}/video`, { cle });
  }

  adresseDeLaVideo(lien: string): string {
    return new URL(lien, this.apiUrl).href;
  }

  interpretVoiceCommand(transcript: string, language: string = 'fr'): Observable<any> {
    return this.http.get<any>(`${this.apiUrl}/courses/interpret-command`, {
      params: { transcript, language },
    });
  }

  getExerciceGifUrl(id: number): string {
    return `${this.apiUrl}/exercices/${id}/gif`;
  }

  changePassword(req: { currentPassword: string; newPassword: string }): Observable<void> {
    return this.http.put<void>(`${this.apiUrl}/settings/password`, req);
  }

  getSettingsInfo(): Observable<InfosCompte> {
    return this.http.get<InfosCompte>(`${this.apiUrl}/settings/me`);
  }

  changeIdentity(req: { prenom: string | null; nom: string | null }): Observable<void> {
    return this.http.put<void>(`${this.apiUrl}/settings/identity`, req);
  }

  changeEmail(req: { newEmail: string }): Observable<void> {
    return this.http.put<void>(`${this.apiUrl}/settings/email`, req);
  }

  changeUsername(req: { newUsername: string }): Observable<{ token: string }> {
    return this.http.put<{ token: string }>(`${this.apiUrl}/settings/username`, req);
  }

  /** Fournisseur d'IA du coach (Mistral ou Gemini). */

  partirVersGoogle(req: { defi: string; natif: boolean }): Observable<{ adresse: string }> {
    return this.http.post<{ adresse: string }>(`${this.apiUrl}/auth/google/depart`, req);
  }

  ouvrirSessionGoogle(preuve: PreuveGoogle): Observable<SessionGoogle> {
    return this.http.post<SessionGoogle>(`${this.apiUrl}/auth/google/session`, preuve);
  }

  inscrireAvecGoogle(req: {
    preuve: PreuveGoogle;
    username: string;
  }): Observable<{ token: string }> {
    return this.http.post<{ token: string }>(`${this.apiUrl}/auth/google/inscription`, req);
  }

  rattacherAGoogle(req: {
    preuve: PreuveGoogle;
    username: string;
    password: string;
  }): Observable<{ token: string }> {
    return this.http.post<{ token: string }>(`${this.apiUrl}/auth/google/rattachement`, req);
  }

  lierGoogle(preuve: PreuveGoogle): Observable<void> {
    return this.http.post<void>(`${this.apiUrl}/settings/google`, preuve);
  }

  delierGoogle(): Observable<void> {
    return this.http.delete<void>(`${this.apiUrl}/settings/google`);
  }

  forgotPassword(email: string): Observable<void> {
    return this.http.post<void>(`${this.apiUrl}/auth/forgot-password`, { email });
  }

  resetPassword(token: string, newPassword: string): Observable<void> {
    return this.http.post<void>(`${this.apiUrl}/auth/reset-password`, { token, newPassword });
  }

  getReposPrefs(): Observable<ReposPrefs> {
    return this.http.get<ReposPrefs>(`${this.apiUrl}/settings/repos`);
  }

  updateReposPrefs(prefs: ReposPrefs): Observable<ReposPrefs> {
    return this.http.put<ReposPrefs>(`${this.apiUrl}/settings/repos`, prefs);
  }

  // WHY: hors réseau, une réponse gardée rendrait la statue d'avant le dernier choix. StatueAffichee
  // retient déjà la dernière montrée.
  getStatue(): Observable<Statue> {
    return this.http
      .get<StatueDto>(`${this.apiUrl}/settings/statue`, sansMemoire())
      .pipe(map(enStatue));
  }

  updateStatue(statue: Statue): Observable<Statue> {
    const choix: StatueDto = { statue: statue === 'atalante' ? 'ATALANTE' : 'ACHILLE' };
    return this.http.put<StatueDto>(`${this.apiUrl}/settings/statue`, choix).pipe(map(enStatue));
  }

  getAssistantsConnectes(): Observable<AccesAssistant[]> {
    return this.http.get<AccesAssistant[]>(`${this.apiUrl}/mcp/acces`);
  }

  deconnecterAssistant(id: number): Observable<void> {
    return this.http.delete<void>(`${this.apiUrl}/mcp/acces/${id}`);
  }

  getClientAssistant(clientId: string, redirection: string): Observable<ClientAssistant> {
    return this.http.get<ClientAssistant>(`${this.apiUrl}/mcp/oauth/client`, {
      params: { clientId, redirection },
    });
  }

  repondreAUnAssistant(demande: AutorisationAssistant): Observable<{ url: string }> {
    return this.http.post<{ url: string }>(`${this.apiUrl}/mcp/oauth/autorisation`, demande);
  }

  // --- Nutrition ---

  getJournee(jour: string): Observable<Journee> {
    return this.http.get<Journee>(`${this.nutrition}/journees/${jour}`, deMemoireDabord());
  }

  getMicronutriments(jour: string): Observable<Nutriment[]> {
    return this.http.get<Nutriment[]>(`${this.nutrition}/journees/${jour}/micronutriments`);
  }

  getBilans(debut: string, fin: string): Observable<BilanDuJour[]> {
    return this.http.get<BilanDuJour[]>(`${this.nutrition}/bilans`, {
      ...deMemoireDabord(),
      params: { debut, fin },
    });
  }

  ajouterRepas(repas: AjoutRepas): Observable<{ journee: Journee; ajoutees: number[] }> {
    return this.http.post<{ journee: Journee; ajoutees: number[] }>(
      `${this.nutrition}/consommations`,
      repas,
    );
  }

  noterLesPrevus(jour: string, cle: string, repasPrevuIds: number[]): Observable<RepasAjoute> {
    return this.http.post<RepasAjoute>(`${this.nutrition}/journees/${jour}/prevus`, {
      cle,
      repasPrevuIds,
    });
  }

  copierRepas(copie: {
    cle: string;
    de: string;
    vers: string;
    moment?: MomentRepas;
  }): Observable<{ journee: Journee; ajoutees: number[] }> {
    return this.http.post<{ journee: Journee; ajoutees: number[] }>(
      `${this.nutrition}/consommations/copie`,
      copie,
    );
  }

  modifierConsommation(id: number, moment: MomentRepas, ligne: LigneRepas): Observable<Journee> {
    return this.http.put<Journee>(`${this.nutrition}/consommations/${id}`, { moment, ligne });
  }

  supprimerConsommations(jour: string, ids: number[]): Observable<Journee> {
    return this.http.delete<Journee>(`${this.nutrition}/journees/${jour}/consommations`, {
      params: { ids },
    });
  }

  analyserRepas(texte: string, photos: string[], langue: string): Observable<LigneAnalysee[]> {
    return this.http.post<LigneAnalysee[]>(`${this.nutrition}/analyse`, { texte, photos, langue });
  }

  noterRepas(repas: RepasDecrit): Observable<RepasNote> {
    return this.http.post<RepasNote>(`${this.nutrition}/oracle`, repas);
  }

  repasDejaNote(cle: string): Observable<RepasNote | null> {
    return this.http.get<RepasNote | null>(`${this.nutrition}/oracle/${cle}`, sansMemoire());
  }

  comprendreLaCommande(demande: SeanceDictee): Observable<CommandeComprise> {
    return this.http.post<CommandeComprise>(`${this.apiUrl}/seances/commande`, demande);
  }

  reconnaitreLaMachine(photo: string, salleId: number | null): Observable<MachineReconnue> {
    return this.http.post<MachineReconnue>(`${this.apiUrl}/seances/machine`, { photo, salleId });
  }

  suivreLaSeance(seance: SeanceSuivie): Observable<void> {
    return this.http.put<void>(`${this.apiUrl}/seances/en-cours`, seance);
  }

  oublierLaSeance(cle: string): Observable<void> {
    return this.http.delete<void>(`${this.apiUrl}/seances/en-cours`, { params: { cle } });
  }

  getOrdresDeSeance(cle: string): Observable<OrdreSeance[]> {
    return this.http.get<OrdreSeance[]>(`${this.apiUrl}/seances/en-cours/ordres`, {
      params: { cle },
    });
  }

  conclureLOrdre(id: number, applique: boolean): Observable<void> {
    return this.http.put<void>(`${this.apiUrl}/seances/en-cours/ordres/${id}`, { applique });
  }

  chercherAliments(q: string): Observable<Aliment[]> {
    return this.http.get<Aliment[]>(`${this.nutrition}/aliments`, { params: { q } });
  }

  chercherProduits(q: string): Observable<Aliment[]> {
    return this.http.get<Aliment[]>(`${this.nutrition}/aliments/marques`, { params: { q } });
  }

  getAlimentsRecents(moment: MomentRepas): Observable<AlimentRecent[]> {
    return this.http.get<AlimentRecent[]>(`${this.nutrition}/aliments/recents`, {
      params: { moment },
    });
  }

  getAlimentParCode(code: string): Observable<Aliment> {
    return this.http.get<Aliment>(`${this.nutrition}/aliments/code-barres/${code}`);
  }

  creerAliment(aliment: NouvelAliment): Observable<Aliment> {
    return this.http.post<Aliment>(`${this.nutrition}/aliments`, aliment);
  }

  getRecettes(): Observable<Recette[]> {
    return this.http.get<Recette[]>(`${this.nutrition}/recettes`, deMemoireDabord());
  }

  enregistrerRecette(recette: RecetteSaisie, id?: number): Observable<Recette> {
    return id === undefined
      ? this.http.post<Recette>(`${this.nutrition}/recettes`, recette)
      : this.http.put<Recette>(`${this.nutrition}/recettes/${id}`, recette);
  }

  supprimerRecette(id: number): Observable<void> {
    return this.http.delete<void>(`${this.nutrition}/recettes/${id}`);
  }

  getSemaineType(): Observable<RepasPrevu[]> {
    return this.http.get<RepasPrevu[]>(`${this.nutrition}/semaine`, deMemoireDabord());
  }

  prevoirRepas(repas: RepasPrevuSaisi): Observable<RepasPrevu> {
    return this.http.post<RepasPrevu>(`${this.nutrition}/semaine`, repas);
  }

  supprimerRepasPrevu(id: number): Observable<void> {
    return this.http.delete<void>(`${this.nutrition}/semaine/${id}`);
  }

  getObjectifNutrition(): Observable<ObjectifNutrition> {
    return this.http.get<ObjectifNutrition>(`${this.nutrition}/objectif`);
  }

  definirObjectifNutrition(objectif: ObjectifNutritionSaisi): Observable<ObjectifNutrition> {
    return this.http.put<ObjectifNutrition>(`${this.nutrition}/objectif`, objectif);
  }

  getPesees(debut: string, fin: string): Observable<Pesee[]> {
    return this.http.get<Pesee[]>(`${this.nutrition}/pesees`, {
      ...deMemoireDabord(),
      params: { debut, fin },
    });
  }

  peser(pesee: Pesee): Observable<Pesee> {
    return this.http.post<Pesee>(`${this.nutrition}/pesees`, pesee);
  }

  supprimerPesee(jour: string): Observable<void> {
    return this.http.delete<void>(`${this.nutrition}/pesees/${jour}`);
  }

  getImportOlympus(): Observable<ImportOlympus> {
    return this.http.get<ImportOlympus>(`${this.nutrition}/import`);
  }

  importerOlympus(compte?: { pseudo: string; motDePasse: string }): Observable<ImportOlympus> {
    return compte
      ? this.http.post<ImportOlympus>(`${this.nutrition}/import/compte`, compte)
      : this.http.post<ImportOlympus>(`${this.nutrition}/import`, {});
  }

  // --- Liaison Fitbit (données santé) ---

  getDepenses(debut: string, fin: string): Observable<DepenseJour[]> {
    return this.http.get<DepenseJour[]>(`${this.apiUrl}/sante/depenses`, {
      ...deMemoireDabord(),
      params: { debut, fin },
    });
  }

  getSanteResume(): Observable<SanteResume> {
    return this.http.get<SanteResume>(`${this.apiUrl}/sante/resume`, deMemoireDabord());
  }

  getSanteJours(jours: number): Observable<SanteJour[]> {
    return this.lireLaSante<SanteJour[]>('jours', { jours });
  }

  getSanteSommeil(jours: number): Observable<SanteSommeil[]> {
    return this.lireLaSante<SanteSommeil[]>('sommeil', { jours });
  }

  getSantePreparations(jours: number): Observable<SantePreparationJour[]> {
    return this.lireLaSante<SantePreparationJour[]>('preparations', { jours });
  }

  getSanteCardioHebdo(semaines: number): Observable<SanteCardioHebdo[]> {
    return this.lireLaSante<SanteCardioHebdo[]>('cardio-hebdo', { semaines });
  }

  getSanteFrequenceCardiaque(date: string): Observable<SanteFcPoint[]> {
    return this.lireLaSante<SanteFcPoint[]>('frequence-cardiaque', { date });
  }

  getSanteSyncEtat(): Observable<SanteSyncEtat[]> {
    return this.http.get<SanteSyncEtat[]>(`${this.apiUrl}/sante/sync`);
  }

  synchroniserLaSante(): Observable<SanteSyncEtat[]> {
    return this.http.post<SanteSyncEtat[]>(`${this.apiUrl}/sante/sync`, {});
  }

  getSanteDisposition(): Observable<SanteCarte[]> {
    return this.http.get<SanteCarte[]>(`${this.apiUrl}/sante/disposition`);
  }

  enregistrerSanteDisposition(cartes: SanteCarte[]): Observable<SanteCarte[]> {
    return this.http.put<SanteCarte[]>(`${this.apiUrl}/sante/disposition`, cartes);
  }

  private lireLaSante<T>(chemin: string, params: Record<string, string | number>): Observable<T> {
    return this.http.get<T>(`${this.apiUrl}/sante/${chemin}`, { ...deMemoireDabord(), params });
  }

  getFitbitStatus(): Observable<FitbitLinkStatus> {
    return this.http.get<FitbitLinkStatus>(`${this.apiUrl}/fitbit/status`);
  }

  getFitbitAuthorizeUrl(): Observable<{ authorizeUrl: string }> {
    return this.http.get<{ authorizeUrl: string }>(`${this.apiUrl}/fitbit/authorize-url`);
  }

  unlinkFitbit(effacer: boolean): Observable<void> {
    return this.http.delete<void>(`${this.apiUrl}/fitbit/link`, { params: { effacer } });
  }

  getFitbitDashboard(days: number = 7): Observable<FitbitDashboard> {
    return this.http.get<FitbitDashboard>(`${this.apiUrl}/fitbit/dashboard?days=${days}`);
  }

  getExports(): Observable<ExportProgramme[]> {
    return this.http.get<ExportProgramme[]>(`${this.apiUrl}/exports`);
  }

  getExport(id: number): Observable<ExportProgramme> {
    return this.http.get<ExportProgramme>(`${this.apiUrl}/exports/${id}`);
  }

  creerExport(requete: ExportProgrammeRequete): Observable<ExportProgramme> {
    return this.http.post<ExportProgramme>(`${this.apiUrl}/exports`, requete);
  }

  modifierExport(id: number, requete: ExportProgrammeRequete): Observable<ExportProgramme> {
    return this.http.put<ExportProgramme>(`${this.apiUrl}/exports/${id}`, requete);
  }

  supprimerExport(id: number): Observable<void> {
    return this.http.delete<void>(`${this.apiUrl}/exports/${id}`);
  }

  telechargerExport(id: number): Observable<Blob> {
    return this.http.get(`${this.apiUrl}/exports/${id}/telecharger`, { responseType: 'blob' });
  }

  getExportMarkdown(id: number): Observable<string> {
    return this.http.get(`${this.apiUrl}/exports/${id}/markdown`, { responseType: 'text' });
  }

  getActivites(
    jours: number = 400,
    source?: 'CHIRON_MUSCU' | 'GOOGLE_DETECTE',
  ): Observable<SanteActiviteDto[]> {
    let url = `${this.apiUrl}/sante/activites?jours=${jours}`;
    if (source) url += `&source=${source}`;
    return this.http.get<SanteActiviteDto[]>(url);
  }

  // --- Profil sportif enrichi ---

  getProfileSetup(): Observable<UserProfileSetup> {
    return this.http.get<UserProfileSetup>(`${this.apiUrl}/profile-setup`);
  }

  getSexe(): Observable<Sexe | null> {
    return this.http
      .get<UserProfileSetup>(`${this.apiUrl}/profile-setup`, deMemoireDabord())
      .pipe(map(({ sexe }) => sexe));
  }

  saveProfileSetup(setup: UserProfileSetup): Observable<UserProfileSetup> {
    return this.http.put<UserProfileSetup>(`${this.apiUrl}/profile-setup`, setup);
  }

  // --- Statistiques ---

  getStatsOverview(): Observable<StatsOverview> {
    return this.http.get<StatsOverview>(`${this.apiUrl}/stats/overview`);
  }

  getRecuperation(): Observable<MuscleRecuperation[]> {
    return this.http.get<MuscleRecuperation[]>(
      `${this.apiUrl}/stats/recuperation`,
      deMemoireDabord(),
    );
  }

  getSemaine(): Observable<Semaine> {
    return this.http.get<Semaine>(`${this.apiUrl}/stats/semaine`, deMemoireDabord());
  }

  getBilanHebdo(semaine: string): Observable<ComparaisonHebdo> {
    return this.http.get<ComparaisonHebdo>(`${this.apiUrl}/stats/bilan-hebdo`, {
      params: { semaine },
    });
  }

  getClePush(): Observable<{ clePublique: string }> {
    return this.http.get<{ clePublique: string }>(`${this.apiUrl}/push/cle-publique`);
  }

  getAppareilsPrevenus(): Observable<string[]> {
    return this.http.get<string[]>(`${this.apiUrl}/push/abonnement`);
  }

  prevenirCetAppareil(abonnement: PushSubscriptionJSON & { langue: string }): Observable<void> {
    return this.http.post<void>(`${this.apiUrl}/push/abonnement`, abonnement);
  }

  nePlusPrevenirCetAppareil(endpoint: string): Observable<void> {
    return this.http.delete<void>(`${this.apiUrl}/push/abonnement`, { body: { endpoint } });
  }

  getStatsVolume(weeks: number = 12): Observable<WeeklyVolumePoint[]> {
    return this.http.get<WeeklyVolumePoint[]>(`${this.apiUrl}/stats/volume?weeks=${weeks}`);
  }

  getStatsMuscles(days: number = 30): Observable<MuscleStats> {
    return this.http.get<MuscleStats>(`${this.apiUrl}/stats/muscles?days=${days}`);
  }

  getStatsExercises(): Observable<ExerciseListItem[]> {
    return this.http.get<ExerciseListItem[]>(`${this.apiUrl}/stats/exercises`);
  }

  getStatsExerciseProgress(nom: string): Observable<ExerciseProgressPoint[]> {
    return this.http.get<ExerciseProgressPoint[]>(
      `${this.apiUrl}/stats/exercises/progress?nom=${encodeURIComponent(nom)}`,
    );
  }

  getStatsNutrition(days: number = 30): Observable<NutritionStats> {
    return this.http.get<NutritionStats>(
      `${this.apiUrl}/stats/nutrition?days=${days}`,
      deMemoireDabord(),
    );
  }

  getStatsBodyweight(days: number = 90): Observable<BodyweightStats> {
    return this.http.get<BodyweightStats>(`${this.apiUrl}/stats/bodyweight?days=${days}`);
  }

  getRecovery(days: number = 30): Observable<RecoveryPoint[]> {
    return this.http.get<RecoveryPoint[]>(`${this.apiUrl}/etat-journalier/recent?days=${days}`);
  }

  getStatsBodyComposition(days: number = 180): Observable<BodyCompositionStats> {
    return this.http.get<BodyCompositionStats>(
      `${this.apiUrl}/stats/body-composition?days=${days}`,
    );
  }

  /** Upload manuel d'un rapport PDF Visbody (test / fallback de l'ingestion par email). */
  uploadVisbodyPdf(file: File): Observable<VisbodyImportResult> {
    const form = new FormData();
    form.append('file', file);
    return this.http.post<VisbodyImportResult>(`${this.apiUrl}/visbody/import`, form);
  }

  /** Upload manuel d'un export CSV Boditrax (alimente la page Composition). */
  uploadBoditraxCsv(file: File): Observable<VisbodyImportResult> {
    const form = new FormData();
    form.append('file', file);
    return this.http.post<VisbodyImportResult>(`${this.apiUrl}/boditrax/import`, form);
  }
}

export interface AccesAssistant {
  id: number;
  nom: string;
  creeLe: string;
  utiliseLe: string | null;
  lectureSeule: boolean;
}

export interface ClientAssistant {
  nom: string;
  hote: string;
}

export interface AutorisationAssistant {
  clientId: string;
  redirection: string;
  defi: string;
  methode: string;
  etat: string | null;
  accordee: boolean;
  lectureSeule: boolean;
}

export interface InfosCompte {
  username: string;
  email: string | null;
  prenom: string | null;
  nom: string | null;
  emailGoogle: string | null;
  motDePasse: boolean;
}

export interface PreuveGoogle {
  code: string;
  verificateur: string;
}

export interface InscriptionGoogle {
  email: string;
  pseudoPropose: string;
  compteExistant: boolean;
  pseudoExistant: string | null;
}

export interface SessionGoogle {
  token: string | null;
  inscription: InscriptionGoogle | null;
}

export interface FitbitLinkStatus {
  linked: boolean;
  needsReconnect: boolean;
  fitbitUserId: string | null;
  scope: string | null;
  linkedAt: string | null;
  expireLe: string | null;
}

export interface ModeleExport {
  id: number;
  titre: string | null;
}

export interface SeanceExport {
  seanceId: number;
  modeleId: number;
}

export interface ExportProgramme {
  id: number;
  nom: string;
  creeA: string;
  modeles: ModeleExport[];
  seances: SeanceExport[];
  seancesExclues: number[];
  nbSeances: number;
}

export interface ExportProgrammeRequete {
  nom: string;
  modeleIds: number[];
  seances: SeanceExport[];
  seancesExclues: number[];
}

export interface FitbitDayPoint {
  date: string;
  steps: number | null;
  sleepHours: number | null;
}

export interface FitbitDashboard {
  linked: boolean;
  needsReconnect: boolean;
  dataAvailable: boolean;
  stepsToday: number | null;
  activeMinutesToday: number | null;
  distanceTodayKm: number | null;
  caloriesToday: number | null;
  sleepHoursLastNight: number | null;
  restingHeartRate: number | null;
  days: FitbitDayPoint[];
}

export type Sexe = 'HOMME' | 'FEMME' | 'AUTRE';

export type NiveauExperience = 'DEBUTANT' | 'INTERMEDIAIRE' | 'AVANCE' | 'EXPERT';

export type ObjectifPrincipal =
  | 'FORCE'
  | 'HYPERTROPHIE'
  | 'ENDURANCE'
  | 'PERTE_DE_GRAS'
  | 'MAINTIEN'
  | 'SANTE_GENERALE';

export type TypeEquipement =
  | 'POIDS_DU_CORPS'
  | 'HALTERES'
  | 'BARRE'
  | 'MACHINE'
  | 'POULIE'
  | 'KETTLEBELL'
  | 'ELASTIQUE'
  | 'BARRE_FIXE'
  | 'ANNEAUX'
  | 'AUTRE';

export type Pratique = 'MUSCULATION' | 'COURSE';

export interface UserProfileSetup {
  isOnboarded: boolean;
  dateNaissance: string | null; // ISO YYYY-MM-DD
  sexe: Sexe | null;
  tailleCm: number | null;
  poidsCorps: number | null;
  pratique: Pratique | null;
  niveauExperience: NiveauExperience | null;
  objectifPrincipal: ObjectifPrincipal | null;
  frequenceVisee: number | null;
  materielDisponible: TypeEquipement[];
  blessures: string | null;
  preferences: string | null;
}

// --- Statistiques ---

export interface StatsOverview {
  seances30: number;
  seancesTotal: number;
  tonnageSemaine: number;
  streakSemaines: number;
  poidsCorps: number | null;
  tier: string;
  tierLevel: number;
  tierCategorie: string;
  dureeMoyenneMin: number | null;
}

export interface MuscleSollicite {
  muscle: string;
  series: number;
}
export interface MuscleRecuperation {
  muscle: string;
  chaleur: number;
  series: number;
  derniereFois: string;
  pretDansHeures: number;
}
export interface SeanceDuJour {
  id: number;
  titre: string | null;
  tonnage: number;
  nbSeries: number;
  dureeMin: number | null;
  muscles: MuscleSollicite[];
}

export interface JourSemaine {
  date: string;
  tonnage: number;
  seances: SeanceDuJour[];
}

export interface Semaine {
  aujourdHui: string;
  frequenceVisee: number | null;
  nbSeances: number;
  tonnage: number;
  streakSemaines: number;
  jours: JourSemaine[];
  semainePrecedente: JourSemaine[];
}

export interface ApercuExercice {
  exerciceDefinitionId: number | null;
  nom: string | null;
  nbSeries: number;
  repsMin: number;
  repsMax: number;
  poidsMax: number;
  dureeMin: number;
}

export interface PropositionSeance {
  id: number;
  titre: string | null;
  nbSeries: number;
  exercices: ApercuExercice[];
  muscles: MuscleSollicite[];
  derniereFois: string | null;
  suggeree: boolean;
}

export interface DepenseJour {
  jour: string;
  totales: number;
  actives: number | null;
  releveA: string;
}

export interface SanteResume {
  linked: boolean;
  needsReconnect: boolean;
  date: string | null;
  pas: number | null;
  distanceM: number | null;
  caloriesTotales: number | null;
  caloriesActives: number | null;
  minutesZoneActive: number | null;
  fcRepos: number | null;
  scoreSommeil: number | null;
  chargeCardioHebdo: number | null;
  scorePreparation: number | null;
}

export interface SanteJour {
  date: string;
  pas: number | null;
  distanceM: number | null;
  caloriesTotales: number | null;
  caloriesActives: number | null;
  minutesZoneActive: number | null;
  minutesZoneBruleuse: number | null;
  minutesZoneCardio: number | null;
  minutesZonePic: number | null;
  fcRepos: number | null;
  fcMin: number | null;
  fcMoyenne: number | null;
  fcMax: number | null;
  vfcMs: number | null;
  chargeCardio: number | null;
  frequenceRespiratoire: number | null;
}

export interface SanteSommeil {
  date: string;
  debut: string;
  fin: string | null;
  sieste: boolean;
  stadesDisponibles: boolean;
  minutesEndormi: number | null;
  minutesEveille: number | null;
  minutesAvantEndormissement: number | null;
  minutesApresReveil: number | null;
  minutesProfond: number | null;
  minutesLeger: number | null;
  minutesParadoxal: number | null;
  minutesAgite: number | null;
  nbReveils: number | null;
  fcSommeilMoyenne: number | null;
  score: number | null;
  scoreDuree: number | null;
  scoreComposition: number | null;
  scoreRestauration: number | null;
}

export interface SanteFcPoint {
  horodatage: string;
  fcMin: number | null;
  fcMoyenne: number | null;
  fcMax: number | null;
}

export interface SanteCardioHebdo {
  semaineDebut: string;
  chargeCardio: number | null;
  cibleBasse: number | null;
  cibleHaute: number | null;
  minutesZoneActive: number | null;
}

export interface SantePreparationJour {
  date: string;
  score: number;
}

export interface SanteSyncEtat {
  typeDonnee: string;
  derniereDateSynchronisee: string | null;
  derniereExecution: string | null;
  statut: 'OK' | 'VIDE' | 'INDISPONIBLE' | 'NON_AUTORISE' | 'QUOTA';
  message: string | null;
}

export interface SanteCarte {
  cle: string;
  large: boolean;
  visible: boolean;
}

export interface WeeklyVolumePoint {
  semaine: string; // date ISO du lundi
  label: string; // « jj/MM »
  tonnage: number;
  nbSeances: number;
  nbSeries: number;
  dureeMoyenneMin: number | null;
}

export interface MuscleStat {
  muscle: string;
  tonnage: number;
  nbSeries: number;
  nbSeances: number;
}

export interface MuscleStats {
  muscles: MuscleStat[];
  negliges: string[];
}

export interface ExerciseListItem {
  nom: string;
  nbSeances: number;
  derniereSeance: string | null;
}

export interface ExerciseProgressPoint {
  date: string;
  chargeMax: number;
  e1rm: number;
  volume: number;
  salleId?: number | null;
}

export interface NutritionPoint {
  date: string;
  kcal: number | null;
  proteines: number | null;
  glucides: number | null;
  lipides: number | null;
  fibres: number | null;
  targetKcal: number | null;
  objectif: Macros | null;
  pas: number | null;
}

export interface NutritionStats {
  linked: boolean;
  jours: NutritionPoint[];
  moyKcal: number | null;
  moyProteines: number | null;
  moyGlucides: number | null;
  moyLipides: number | null;
  moyTargetKcal: number | null;
}

export interface BodyweightPoint {
  date: string;
  poids: number;
}

export interface BodyweightStats {
  linked: boolean;
  points: BodyweightPoint[];
}

export interface BodyCompositionPoint {
  date: string;
  note: number | null;
  poids: number | null;
  masseMusculaire: number | null;
  mms: number | null;
  mgc: number | null;
  mmc: number | null;
  tgcPct: number | null;
  imc: number | null;
  rth: number | null;
  mbKcal: number | null;
  ageMetabolique: number | null;
  graisseViscerale: number | null;
  eauTotale: number | null;
  eauIntra: number | null;
  eauExtra: number | null;
  ratioEcwTbw: number | null;
  masseProteine: number | null;
  selInorganique: number | null;
  // Masse grasse par segment (kg).
  mgcBrasGauche: number | null;
  mgcBrasDroit: number | null;
  mgcTronc: number | null;
  mgcJambeGauche: number | null;
  mgcJambeDroite: number | null;
  // Masse musculaire par segment (kg).
  muscleBrasGauche: number | null;
  muscleBrasDroit: number | null;
  muscleTronc: number | null;
  muscleJambeGauche: number | null;
  muscleJambeDroite: number | null;
}

export interface BodyCompositionStats {
  hasData: boolean;
  points: BodyCompositionPoint[];
}

export interface VisbodyImportResult {
  outcome: 'IMPORTED' | 'DUPLICATE' | 'USER_NOT_FOUND' | 'INVALID';
  detail: string;
}

export type TypeActivite =
  | 'MUSCULATION'
  | 'MARCHE'
  | 'COURSE'
  | 'VELO'
  | 'FOOTBALL'
  | 'SPORT_AUTRE';

export interface SanteActiviteDto {
  id: number;
  source: 'CHIRON_MUSCU' | 'GOOGLE_DETECTE';
  typeActivite: TypeActivite;
  startTime: string;
  endTime: string;
  dureeMin: number | null;
  calories: number | null;
  caloriesEstimees: boolean;
  fcMoyenne: number | null;
  fcMin: number | null;
  fcMax: number | null;
  minutesZoneBasse: number | null;
  minutesZoneBruleuse: number | null;
  minutesZoneCardio: number | null;
  minutesZonePic: number | null;
  minutesZoneActive: number | null;
  chargeCardio: number | null;
  seanceId: number | null;
  enrichissementEnCours: boolean;
}

export interface RecoveryPoint {
  date: string;
  sommeilHeures: number | null;
  fatigue: number | null;
  courbatures: number | null;
  stress: number | null;
  energie: number | null;
  notes: string | null;
}

export interface SeanceResume {
  id: number;
  titre: string;
  startTime: string | null;
  numberOfExercises: number;
  totalSeries: number;
}

export interface Profil {
  username: string;
  icon: string | null;
  isPublic: boolean;
  isMyCoach: boolean;
  amICoach: boolean;
  isAdmin: boolean;
  totalSessions: number;
  averageSeriesPerMonth: number;
  performanceTier: string | null;
  performanceTierLevel: number;
  programmes: SeanceResume[];
  historiqueRecent: SeanceResume[];
}

export interface PerformanceExercise {
  exerciseType: string;
  nom: string;
  poids: number | null;
  nombreReps: number | null;
  tempsSecondes?: number | null;
  distanceKm?: number | null;
  rm1Estime: number | null;
  ratioPerformance: number | null;
  tier: string;
  tierLevel: number;
  tierCategorie: string;
  seuils?: number[];
  recordedAt: string | null;
}

export interface PerformanceSummary {
  overallTier: string;
  overallTierLevel: number;
  overallTierCategorie: string;
  poidsCorps: number | null;
  sexe: string | null;
  exercises: PerformanceExercise[];
}

function texteRecu(evenement: HttpEvent<string>): string {
  if (evenement.type === HttpEventType.DownloadProgress && 'partialText' in evenement) {
    return (evenement.partialText as string | undefined) ?? '';
  }
  return evenement.type === HttpEventType.Response ? (evenement.body ?? '') : '';
}
