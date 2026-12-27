// Faux service de montre : même parcours OAuth et mêmes réponses que Google Health, avec 90 jours de
// données fictives calées sur les séances du compte. Aucune page Google n'est imitée : l'autorisation
// redirige directement vers l'application.
import { decaler, ecartEnJours, entier, entre, hasard, JOUR, jourDeSemaine, SEANCES_DE_LA_SEMAINE } from '../commun.mjs';

const DECALAGE = '+01:00';
const TYPES_D_EXERCICE = { course: 'RUNNING' };

const enUtc = (jour, heure) => new Date(`${jour}T${heure}:00${DECALAGE}`);
const plus = (date, minutes) => new Date(+date + minutes * 60_000);
const civil = (iso) => {
  const [year, month, day] = iso.split('-').map(Number);
  return { date: { year, month, day } };
};
const duree = (minutes) => `${Math.round(minutes * 60)}s`;

function journee(jour) {
  const tirage = hasard(`montre-${jour}`);
  const seance = SEANCES_DE_LA_SEMAINE.find((s) => s.jour === jourDeSemaine(jour));
  const veille = SEANCES_DE_LA_SEMAINE.find((s) => s.jour === jourDeSemaine(decaler(jour, -1)));
  const forme = 1 - Math.min(90, Math.max(0, ecartEnJours(jour, JOUR))) / 90;
  const course = seance?.type === 'course';
  return {
    jour,
    tirage,
    seance,
    pas: entier(tirage, 7200, 9800) + (course ? 5200 : seance ? 1300 : 0),
    pouls: Math.round(58 - forme * 5 + (veille?.type === 'jambes' ? 2 : 0) + entre(tirage, -1.2, 1.2)),
    variabilite: 52 + forme * 11 - (veille?.type === 'jambes' ? 7 : 0) + entre(tirage, -4, 4),
    respiration: 14.2 + entre(tirage, -0.5, 0.5),
    dort: entier(tirage, 425, 475) + (jourDeSemaine(jour) >= 5 ? 25 : 0),
    actives: entier(tirage, 380, 520) + (seance ? Math.round(seance.minutes * 7.2) : 0),
    zones: seance ? { PEAK: course ? 6 : 2, VIGOROUS: course ? 21 : 12, MODERATE: course ? 11 : 31 } : { PEAK: 0, VIGOROUS: 1, MODERATE: entier(tirage, 6, 16) },
  };
}

function joursEntre(debut, fin) {
  const jours = [];
  for (let jour = debut; jour <= fin; jour = decaler(jour, 1)) if (jour <= JOUR) jours.push(jour);
  return jours;
}

const CUMULS = {
  steps: (j) => ({ steps: { countSum: String(partDuJour(j, j.pas)) } }),
  distance: (j) => ({ distance: { metersSum: String(partDuJour(j, j.pas) * 745) } }),
  'total-calories': (j) => ({ totalCalories: { kcalSum: partDuJour(j, 1840) + partDuJour(j, j.actives) } }),
  'active-energy-burned': (j) => ({ activeEnergyBurned: { kcalSum: partDuJour(j, j.actives) } }),
  'active-zone-minutes': (j) => ({ activeZoneMinutes: { minutesSum: String(j.zones.MODERATE + 2 * (j.zones.VIGOROUS + j.zones.PEAK)) } }),
  'time-in-heart-rate-zone': (j) => ({
    timeInHeartRateZone: {
      timeInHeartRateZones: Object.entries(j.zones).map(([heartRateZone, minutes]) => ({ heartRateZone, duration: duree(minutes) })),
    },
  }),
};

const partDuJour = (j, total) => (j.jour === JOUR ? Math.round(total * 0.78) : total);

function sommeil(j) {
  const reveil = enUtc(j.jour, `0${entier(j.tirage, 6, 7)}:${String(entier(j.tirage, 10, 50)).padStart(2, '0')}`);
  const eveille = entier(j.tirage, 22, 38);
  const debut = plus(reveil, -(j.dort + eveille));
  const profond = Math.round(j.dort * entre(j.tirage, 0.17, 0.21));
  const paradoxal = Math.round(j.dort * entre(j.tirage, 0.21, 0.25));
  const minutes = { DEEP: profond, REM: paradoxal, LIGHT: j.dort - profond - paradoxal, AWAKE: eveille };
  return {
    name: `users/demo/dataTypes/sleep/dataPoints/${j.jour}`,
    sleep: {
      interval: { startTime: debut.toISOString(), endTime: reveil.toISOString(), civilEndTime: civil(j.jour) },
      metadata: { externalId: `nuit-${j.jour}`, mainSleep: true, stagesStatus: 'SUCCEEDED' },
      summary: {
        minutesAsleep: String(j.dort),
        minutesAwake: String(eveille),
        minutesToFallAsleep: '9',
        minutesAfterWakeUp: '4',
        stagesSummary: Object.entries(minutes).map(([type, total]) => ({ type, minutes: String(total), count: '4' })),
      },
      stages: phases(debut, minutes),
      shortAwakenings: [],
    },
  };
}

function phases(debut, minutes) {
  const ordre = ['LIGHT', 'DEEP', 'LIGHT', 'REM', 'AWAKE'];
  const parts = { LIGHT: 8, DEEP: 4, REM: 4, AWAKE: 4 };
  const suite = [];
  let instant = debut;
  for (let cycle = 0; cycle < 4; cycle++) {
    for (const type of ordre) {
      const fin = plus(instant, minutes[type] / parts[type]);
      suite.push({ type, startTime: instant.toISOString(), endTime: fin.toISOString() });
      instant = fin;
    }
  }
  return suite;
}

function exercice(j) {
  if (!j.seance || j.jour >= JOUR) return null;
  const debut = enUtc(j.jour, j.seance.heure);
  const course = j.seance.type === 'course';
  return {
    name: `users/demo/dataTypes/exercise/dataPoints/${j.jour}`,
    exercise: {
      interval: { startTime: debut.toISOString(), endTime: plus(debut, j.seance.minutes).toISOString() },
      exerciseType: TYPES_D_EXERCICE[j.seance.type] ?? 'STRENGTH_TRAINING',
      metricsSummary: {
        caloriesKcal: Math.round(j.seance.minutes * (course ? 11 : 6.6)),
        averageHeartRateBeatsPerMinute: String(course ? 152 : entier(j.tirage, 112, 124)),
        activeZoneMinutes: String(j.zones.MODERATE + 2 * (j.zones.VIGOROUS + j.zones.PEAK)),
        ...(course ? { distanceMillimeters: 7_200_000 } : {}),
        heartRateZoneDurations: {
          lightTime: duree(j.seance.minutes - j.zones.MODERATE - j.zones.VIGOROUS - j.zones.PEAK),
          moderateTime: duree(j.zones.MODERATE),
          vigorousTime: duree(j.zones.VIGOROUS),
          peakTime: duree(j.zones.PEAK),
        },
      },
    },
  };
}

function pouls(debutUtc, finUtc, pasEnSecondes) {
  const points = [];
  const limite = +enUtc(JOUR, '18:05');
  for (let t = +new Date(debutUtc); t < Math.min(+new Date(finUtc), limite); t += pasEnSecondes * 1000) {
    const local = new Date(t + 3_600_000);
    const j = journee(local.toISOString().slice(0, 10));
    const minute = local.getUTCHours() * 60 + local.getUTCMinutes();
    const [h, m] = (j.seance?.heure ?? '0:0').split(':').map(Number);
    const depuis = minute - (h * 60 + m);
    const ondule = Math.sin(t / 1.7e6) * 5 + Math.sin(t / 6.1e5) * 4;
    let moyenne = minute < 400 ? j.pouls + 1 + ondule * 0.4 : 72 + ondule * 1.6;
    if (j.seance && depuis >= 0 && depuis < j.seance.minutes) moyenne = (j.seance.type === 'course' ? 150 : 116) + ondule * 2.4;
    points.push({
      startTime: new Date(t).toISOString(),
      endTime: new Date(t + pasEnSecondes * 1000).toISOString(),
      heartRate: {
        beatsPerMinuteMin: Math.round(moyenne - 6),
        beatsPerMinuteAvg: Math.round(moyenne),
        beatsPerMinuteMax: Math.round(moyenne + 9),
      },
    });
  }
  return points;
}

const LISTES = {
  'daily-resting-heart-rate': (j) => ({ dailyRestingHeartRate: { date: civil(j.jour).date, beatsPerMinute: String(j.pouls) } }),
  'daily-respiratory-rate': (j) => ({ dailyRespiratoryRate: { date: civil(j.jour).date, breathsPerMinute: j.respiration } }),
  'daily-heart-rate-variability': (j) => ({
    dailyHeartRateVariability: {
      date: civil(j.jour).date,
      averageHeartRateVariabilityMilliseconds: j.variabilite,
      deepSleepRootMeanSquareOfSuccessiveDifferencesMilliseconds: j.variabilite + 4,
    },
  }),
  sleep: sommeil,
  exercise: exercice,
};

const lireCorps = async (requete) => {
  let texte = '';
  for await (const morceau of requete) texte += morceau;
  return texte;
};

const isoDe = ({ date: { year, month, day } }) => `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;

export async function montre(requete, reponse, url, envoyer) {
  if (url.pathname.endsWith('/autoriser')) {
    const retour = new URL(url.searchParams.get('redirect_uri'));
    retour.searchParams.set('code', 'code-de-demonstration');
    retour.searchParams.set('state', url.searchParams.get('state') ?? '');
    reponse.writeHead(302, { location: retour.href }).end();
    return;
  }
  if (url.pathname.endsWith('/jeton')) {
    return envoyer({ access_token: 'jeton-de-demonstration', refresh_token: 'suite-de-demonstration', expires_in: 3600, scope: 'demo', token_type: 'Bearer' });
  }
  if (url.pathname.endsWith('/revoquer')) return envoyer({});

  const trouve = url.pathname.match(/dataTypes\/([a-z-]+)\/dataPoints(?::(\w+))?$/);
  if (!trouve) return envoyer({ error: { message: `route inconnue : ${url.pathname}` } }, 404);
  const [, type, operation] = trouve;

  if (operation === 'dailyRollUp' && CUMULS[type]) {
    const { range } = JSON.parse(await lireCorps(requete));
    const jours = joursEntre(isoDe(range.start), decaler(isoDe(range.end), -1));
    return envoyer({
      rollupDataPoints: jours.map((jour) => ({ civilStartTime: civil(jour), civilEndTime: civil(decaler(jour, 1)), ...CUMULS[type](journee(jour)) })),
    });
  }
  if (operation === 'rollUp' && type === 'heart-rate') {
    const { range, windowSize } = JSON.parse(await lireCorps(requete));
    return envoyer({ rollupDataPoints: pouls(range.startTime, range.endTime, parseInt(windowSize, 10)) });
  }
  if (operation === 'rollUp' && type === 'total-calories') {
    const { range } = JSON.parse(await lireCorps(requete));
    const heures = (new Date(range.endTime) - new Date(range.startTime)) / 3_600_000;
    const { actives } = journee(new Date(+new Date(range.startTime) + 3_600_000).toISOString().slice(0, 10));
    return envoyer({ rollupDataPoints: [{ startTime: range.startTime, endTime: range.endTime, totalCalories: { kcalSum: Math.round((heures / 24) * (1840 + actives)) } }] });
  }
  if (requete.method === 'POST' && type === 'exercise') {
    await lireCorps(requete);
    return envoyer({ done: true, response: { name: `users/demo/dataTypes/exercise/dataPoints/envoi-${Date.now()}` } });
  }
  if (requete.method === 'GET' && LISTES[type]) {
    const depuis = url.searchParams.get('filter')?.match(/\d{4}-\d{2}-\d{2}/)?.[0] ?? decaler(JOUR, -90);
    const points = joursEntre(depuis, JOUR).map((jour) => LISTES[type](journee(jour))).filter(Boolean);
    return envoyer({ dataPoints: points });
  }
  return envoyer({ error: { message: `opération inconnue : ${type} ${operation ?? requete.method}` } }, 400);
}
