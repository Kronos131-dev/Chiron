import { Injectable } from '@angular/core';
import { App } from '@capacitor/app';
import { PluginListenerHandle, registerPlugin } from '@capacitor/core';

interface ChironMajPlugin {
  installer(options: { url: string; empreinte: string }): Promise<void>;
  addListener(
    evenement: 'progression',
    ecouter: (etat: { part: number }) => void,
  ): Promise<PluginListenerHandle>;
}

const ChironMaj = registerPlugin<ChironMajPlugin>('ChironMaj');

@Injectable({ providedIn: 'root' })
export class InstallateurApkService {
  async versionInstallee(): Promise<string> {
    return (await App.getInfo()).build;
  }

  async installer(
    { url, empreinte }: { url: string; empreinte: string },
    avancer: (part: number) => void,
  ): Promise<void> {
    const suivi = await ChironMaj.addListener('progression', ({ part }) => avancer(part));
    try {
      await ChironMaj.installer({ url, empreinte });
    } finally {
      void suivi.remove();
    }
  }
}
