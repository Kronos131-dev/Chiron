import { Haptics, ImpactStyle, NotificationType } from '@capacitor/haptics';

const sansRetour = () => undefined;

export function vibrerLegerement(): void {
  Haptics.impact({ style: ImpactStyle.Light }).catch(sansRetour);
}

export function vibrerFort(): void {
  Haptics.impact({ style: ImpactStyle.Heavy }).catch(sansRetour);
}

export function vibrerDeReussite(): void {
  Haptics.notification({ type: NotificationType.Success }).catch(sansRetour);
}
