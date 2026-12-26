import { Component, OnInit, signal } from '@angular/core';
import { AccesAssistant, ChironApi } from '../../service/chiron-api';
import { DialogueService } from '../../service/dialogue.service';
import { I18nService } from '../../service/i18n.service';
import { NotificationService } from '../../service/notification.service';
import { copierTexte } from '../../service/presse-papiers';
import { TranslatePipe } from '../../service/translate.pipe';
import { Chargement, EN_ATTENTE, suivre } from '../../util/chargement';
import { ilYA } from '../../util/dates';
import { HeaderComponent } from '../shared/header/header';
import { Bouton } from '../ui/bouton/bouton';
import { Etat } from '../ui/etat/etat';

const ADRESSE = 'https://chiron-sanctuaire.fr/api/mcp';

@Component({
  selector: 'app-assistants',
  imports: [Bouton, Etat, HeaderComponent, TranslatePipe],
  templateUrl: './assistants.html',
})
export class Assistants implements OnInit {
  protected readonly adresse = ADRESSE;
  protected readonly etapes = ['assistants.etape1', 'assistants.etape2', 'assistants.etape3'];
  protected readonly exemples = [
    'assistants.exempleRepas',
    'assistants.exempleVideo',
    'assistants.exempleBilan',
    'assistants.exempleSeance',
    'assistants.exempleMachines',
  ];
  protected readonly acces = signal<Chargement<AccesAssistant[]>>(EN_ATTENTE);

  constructor(
    private api: ChironApi,
    private dialogue: DialogueService,
    private i18n: I18nService,
    private notifications: NotificationService,
  ) {}

  ngOnInit(): void {
    this.charger();
  }

  protected charger(): void {
    suivre(this.api.getAssistantsConnectes(), this.acces);
  }

  protected usage(acces: AccesAssistant): string {
    const usage = acces.utiliseLe
      ? this.i18n.t('assistants.utilise', {
          quand: ilYA(acces.utiliseLe, new Date(), this.i18n.lang()),
        })
      : this.i18n.t('assistants.jamais');
    return acces.lectureSeule ? this.i18n.t('assistants.lectureSeule', { usage }) : usage;
  }

  protected async copier(): Promise<void> {
    try {
      await copierTexte(Promise.resolve(ADRESSE));
      this.notifications.succes(this.i18n.t('assistants.copiee'));
    } catch {
      this.notifications.erreur(this.i18n.t('assistants.copieImpossible'));
    }
  }

  protected async deconnecter({ id, nom }: AccesAssistant): Promise<void> {
    const confirme = await this.dialogue.confirmer({
      titre: this.i18n.t('assistants.retirerTitre', { nom }),
      message: this.i18n.t('assistants.retirerMessage'),
      action: this.i18n.t('assistants.retirer'),
      danger: true,
    });
    if (!confirme) return;
    this.api.deconnecterAssistant(id).subscribe({
      next: () => this.charger(),
      error: () => this.notifications.erreur(this.i18n.t('assistants.retraitImpossible')),
    });
  }
}
