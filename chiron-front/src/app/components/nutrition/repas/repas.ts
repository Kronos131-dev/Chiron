import { Component, OnInit, computed, signal } from '@angular/core';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { phosphorBarcode, phosphorPlus } from '@ng-icons/phosphor-icons/regular';
import { ChironApi } from '../../../service/chiron-api';
import { DialogueService } from '../../../service/dialogue.service';
import { JourneeOlympusService } from '../../../service/journee-olympus.service';
import { TranslatePipe } from '../../../service/translate.pipe';
import {
  Aliment,
  DESCRIPTION_MAX,
  Recette,
  RepasAjoute,
  RepasPrevu,
  cleUnique,
  momentPour,
  regrouperParRepas,
} from '../../../shared/nutrition';
import { Chargement, EN_ATTENTE, suivre } from '../../../util/chargement';
import { HeaderComponent } from '../../shared/header/header';
import { Bouton } from '../../ui/bouton/bouton';
import { Saisie } from '../../ui/champ/saisie';
import { Etat } from '../../ui/etat/etat';
import { Redaction, Redige } from '../../ui/redaction/redaction';
import { AjoutProduit, ProduitScanne } from '../ajout-produit/ajout-produit';
import { AjoutRepas, DonneesAjoutRepas } from '../ajout-repas/ajout-repas';
import { CarteRepas } from '../carte-repas/carte-repas';
import { ChoixJour } from '../choix-jour/choix-jour';
import { CommePrevu } from '../comme-prevu/comme-prevu';
import { EditionRecette } from '../edition-recette/edition-recette';
import { JourDuPlanning } from '../jour-du-planning/jour-du-planning';
import { Scanner } from '../scanner/scanner';

@Component({
  selector: 'app-repas',
  imports: [
    Bouton,
    CarteRepas,
    ChoixJour,
    CommePrevu,
    Etat,
    HeaderComponent,
    JourDuPlanning,
    NgIcon,
    Redaction,
    Saisie,
    TranslatePipe,
  ],
  providers: [provideIcons({ phosphorBarcode, phosphorPlus })],
  templateUrl: './repas.html',
})
export class Repas implements OnInit {
  protected readonly DESCRIPTION_MAX = DESCRIPTION_MAX;
  protected readonly SEUIL_DE_RECHERCHE = 8;
  protected readonly repas = signal<Chargement<Recette[]>>(EN_ATTENTE);
  protected readonly recherche = signal('');
  protected readonly ajoutEnCours = signal<number | null>(null);
  protected readonly validation = signal<number | null>(null);

  protected readonly prevus = computed(() => this.duJour()?.prevus ?? []);
  protected readonly consommations = computed(() => this.duJour()?.consommations ?? []);
  protected readonly visibles = computed(() => {
    const repas = this.repas();
    if (repas.etat !== 'pret') return [];
    const cherche = sansAccent(this.recherche());
    const manges = regrouperParRepas(this.consommations());
    const dejaMontres = new Set(this.prevus().map(({ recetteId }) => recetteId));
    return repas.valeur
      .filter(({ id, nom }) => (cherche ? sansAccent(nom).includes(cherche) : !dejaMontres.has(id)))
      .map((repas) => ({
        repas,
        fois: manges.filter(({ lot, nom }) => lot && nom === repas.nom).length,
      }));
  });

  private readonly duJour = computed(() => {
    const journee = this.journee.journee();
    return journee.etat === 'pret' ? journee.valeur : null;
  });

  constructor(
    protected readonly journee: JourneeOlympusService,
    private api: ChironApi,
    private dialogue: DialogueService,
  ) {}

  ngOnInit(): void {
    this.journee.ouvrir();
    this.charger();
  }

  protected charger(): void {
    suivre(this.api.getRecettes(), this.repas);
  }

  protected composer(repas?: Recette): void {
    this.dialogue.ouvrirFeuille<boolean>(EditionRecette, repas).closed.subscribe((modifie) => {
      if (modifie) this.charger();
    });
  }

  protected recettePrevue({ recetteId }: RepasPrevu): Recette | undefined {
    const repas = this.repas();
    return repas.etat === 'pret' ? repas.valeur.find(({ id }) => id === recetteId) : undefined;
  }

  protected noter(description: Redige): void {
    const donnees: DonneesAjoutRepas = { jour: this.journee.jour(), description };
    this.dialogue.ouvrirFeuille(AjoutRepas, donnees);
  }

  protected scanner(): void {
    this.dialogue.ouvrirFeuille<Aliment>(Scanner).closed.subscribe((aliment) => {
      if (aliment) this.ajouterLeProduit(aliment);
    });
  }

  protected manger({ id }: Recette): void {
    if (this.ajoutEnCours() !== null) return;
    this.ajoutEnCours.set(id);
    this.journee.enregistrer(
      this.api.ajouterRepas({
        cle: cleUnique(),
        jour: this.journee.jour(),
        moment: momentPour(new Date()),
        recetteId: id,
        portions: 1,
      }),
      () => this.ajoutEnCours.set(null),
    );
  }

  protected valider(prevu: RepasPrevu): void {
    const jour = this.journee.jour();
    this.validation.set(prevu.id);
    this.journee.enregistrer(
      this.api.ajouterRepas({
        cle: `prevu-${prevu.id}-${jour}-${cleUnique().slice(0, 8)}`,
        jour,
        moment: momentPour(new Date()),
        repasPrevuId: prevu.id,
      }),
      () => this.validation.set(null),
    );
  }

  private ajouterLeProduit(aliment: Aliment): void {
    const produit: ProduitScanne = { jour: this.journee.jour(), aliment };
    this.dialogue.ouvrirFeuille<RepasAjoute>(AjoutProduit, produit).closed.subscribe((ajoute) => {
      if (ajoute) this.journee.annoncer(ajoute);
    });
  }
}

function sansAccent(texte: string): string {
  return texte.trim().toLowerCase().normalize('NFD').replace(/\p{M}/gu, '');
}
