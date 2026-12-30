// WHY: le navigateur rend l'écran à la veille dès que la page passe derrière une autre, et ne reprend
// pas la main au retour. Il refuse aussi en économie d'énergie : l'écran s'éteint alors comme avant.
export function garderLEcranAllume(): () => void {
  let verrou: WakeLockSentinel | null = null;
  let rendu = false;

  const demander = () => {
    if (document.visibilityState !== 'visible') return;
    (navigator as Partial<Navigator>).wakeLock
      ?.request('screen')
      .then((obtenu) => {
        if (rendu) return obtenu.release();
        verrou = obtenu;
        return undefined;
      })
      .catch(() => undefined);
  };

  document.addEventListener('visibilitychange', demander);
  demander();

  return () => {
    rendu = true;
    document.removeEventListener('visibilitychange', demander);
    verrou?.release().catch(() => undefined);
  };
}
