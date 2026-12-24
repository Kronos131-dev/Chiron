import { Component, ElementRef, OnInit, computed, effect, signal, viewChild } from '@angular/core';
import { Router } from '@angular/router';
import { NgIcon, provideIcons } from '@ng-icons/core';
import {
  phosphorArrowDown,
  phosphorChatsCircle,
  phosphorPlus,
} from '@ng-icons/phosphor-icons/regular';
import { ChironApi } from '../../service/chiron-api';
import { DialogueService } from '../../service/dialogue.service';
import { DiscussionService } from '../../service/discussion.service';
import { JourneeOlympusService } from '../../service/journee-olympus.service';
import { TranslatePipe } from '../../service/translate.pipe';
import { pourUnAssistant } from '../../shared/discussion';
import { RepasAjoute } from '../../shared/nutrition';
import { jourIso } from '../../util/dates';
import { AjoutRepas, DonneesAjoutRepas } from '../nutrition/ajout-repas/ajout-repas';
import { Guide } from '../shared/guide/guide';
import { HeaderComponent } from '../shared/header/header';
import { Bouton } from '../ui/bouton/bouton';
import { Redaction, Redige } from '../ui/redaction/redaction';
import { Conversations } from './conversations/conversations';
import { Message } from './message/message';

const PRES_DU_BAS_PX = 80;

@Component({
  selector: 'app-chat',
  imports: [Bouton, HeaderComponent, Message, NgIcon, Redaction, TranslatePipe],
  providers: [provideIcons({ phosphorArrowDown, phosphorChatsCircle, phosphorPlus })],
  templateUrl: './chat.html',
})
export class Chat implements OnInit {
  protected readonly suggestions = [
    'chat.suggestionSeance',
    'chat.suggestionProgres',
    'chat.suggestionMuscles',
    'chat.suggestionProteines',
  ];
  protected readonly enBas = signal(true);
  protected readonly relais = computed(() => {
    const [demande, reponse] = this.discussion.messages().slice(-2);
    const finie = reponse?.auteur === 'coach' && !reponse.enCours;
    return finie && pourUnAssistant(demande.texte) ? demande.texte : null;
  });

  private readonly fil = viewChild.required<ElementRef<HTMLElement>>('fil');

  constructor(
    protected readonly discussion: DiscussionService,
    private api: ChironApi,
    private dialogue: DialogueService,
    private journee: JourneeOlympusService,
    private router: Router,
  ) {
    effect(() => {
      const vide = !this.discussion.messages().length;
      this.discussion.echec();
      if (!vide && this.enBas())
        queueMicrotask(() => requestAnimationFrame(() => this.descendre()));
    });
  }

  ngOnInit(): void {
    this.discussion.ouvrir();
    this.api.getProfileSetup().subscribe({
      next: ({ isOnboarded }) => {
        if (!isOnboarded) this.router.navigate(['/onboarding']);
      },
      error: () => undefined,
    });
  }

  protected envoyer(redige: Redige): void {
    if (redige.photos.length) {
      this.noterLeRepas(redige);
      return;
    }
    this.demander(redige.texte);
  }

  protected demander(message: string): void {
    this.enBas.set(true);
    this.discussion.envoyer(message);
  }

  protected mesurer(): void {
    const { scrollTop, scrollHeight, clientHeight } = this.fil().nativeElement;
    this.enBas.set(scrollHeight - scrollTop - clientHeight < PRES_DU_BAS_PX);
  }

  protected descendre(): void {
    const fil = this.fil().nativeElement;
    fil.scrollTop = fil.scrollHeight;
  }

  protected ouvrirLesConversations(): void {
    this.dialogue.ouvrirFeuille(Conversations);
  }

  protected decouvrir(): void {
    this.dialogue.ouvrirFeuille(Guide);
  }

  private noterLeRepas(description: Redige): void {
    const donnees: DonneesAjoutRepas = { jour: jourIso(new Date()), description };
    this.dialogue.ouvrirFeuille<RepasAjoute>(AjoutRepas, donnees).closed.subscribe((ajoute) => {
      if (ajoute) this.journee.annoncer(ajoute);
    });
  }
}
