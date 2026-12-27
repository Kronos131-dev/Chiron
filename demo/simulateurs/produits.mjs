// Fiche produit fictive au format Open Food Facts. Le code commence par 2 : cette plage est réservée à
// l'usage interne des magasins, elle ne désigne donc aucun vrai produit.
export const CODE_BARRES = '2001234567893';

const FICHES = {
  [CODE_BARRES]: {
    code: CODE_BARRES,
    product_name_fr: 'Skyr nature',
    brands: 'Laiterie du Pélion',
    serving_quantity: 150,
    nutriments: {
      'energy-kcal_100g': 63, proteins_100g: 10.8, carbohydrates_100g: 4, fat_100g: 0.2,
      fiber_100g: 0, sugars_100g: 4, 'saturated-fat_100g': 0.1, salt_100g: 0.12,
    },
  },
};

export function produits(url, envoyer) {
  const code = url.pathname.match(/product\/(\d+)\.json$/)?.[1];
  if (!code) return envoyer({ hits: [] });
  return FICHES[code] ? envoyer({ status: 1, product: FICHES[code] }) : envoyer({ status: 0 }, 404);
}
