// @ts-nocheck -- lancé par `bun test` (intégré à Bun) : ses types ne sont pas installés dans le backoffice.
/**
 * Paramètres > Vente > Relances (03/12) : le délai avant le son d'un panier à
 * relancer. Mêmes bornes que le serveur : 0 à 30 min, à la demi-minute.
 */
import { describe, expect, test } from 'bun:test';
import {
  CHOIX_DELAI_SON,
  CLE_DELAI_SON,
  DELAI_SON_PAR_DEFAUT,
  choixDelaiSon,
  delaiSonLu,
  effetDelaiSon,
  libelleDelaiSon,
  valeurAEnregistrer,
} from '../reglages-relances';

describe('délai avant le son des relances', () => {
  test('la clé est celle que lit le serveur', () => {
    expect(CLE_DELAI_SON).toBe('commandes.relance_delai_minutes');
  });

  test('rien d’enregistré : le défaut du serveur, 1 min 30', () => {
    expect(DELAI_SON_PAR_DEFAUT).toBe(1.5);
    expect(delaiSonLu(undefined)).toBe(1.5);
    expect(delaiSonLu(null)).toBe(1.5);
    expect(delaiSonLu('  ')).toBe(1.5);
  });

  test('valeur enregistrée : lue telle quelle, point ou virgule ; 0 = tout de suite', () => {
    expect(delaiSonLu('0')).toBe(0);
    expect(delaiSonLu('3')).toBe(3);
    expect(delaiSonLu('2.5')).toBe(2.5);
    expect(delaiSonLu('1,5')).toBe(1.5);
    expect(delaiSonLu('30')).toBe(30);
  });

  test('hors bornes, hors pas ou illisible : le défaut, comme le serveur', () => {
    for (const valeur of ['-1', '31', '2.7', 'trois', 'NaN']) expect(delaiSonLu(valeur)).toBe(1.5);
  });

  test('tout ce que l’écran propose est accepté par le serveur', () => {
    for (const minutes of CHOIX_DELAI_SON) expect(delaiSonLu(valeurAEnregistrer(minutes))).toBe(minutes);
  });

  test('libellés : jamais « 1.5 min » ni « 0 min »', () => {
    expect(CHOIX_DELAI_SON.map(libelleDelaiSon)).toEqual([
      'Tout de suite',
      '30 s',
      '1 min',
      '1 min 30',
      '2 min',
      '3 min',
      '5 min',
      '10 min',
    ]);
  });

  test('un délai réglé autrement (4 min) reste proposé, à sa place', () => {
    expect(choixDelaiSon(1.5)).toEqual(CHOIX_DELAI_SON);
    expect(choixDelaiSon(4)).toEqual([0, 0.5, 1, 1.5, 2, 3, 4, 5, 10]);
  });

  test('effet dit en une phrase', () => {
    expect(effetDelaiSon(0)).toBe("Le son retentit dès qu'un panier non payé est créé.");
    expect(effetDelaiSon(1.5)).toBe(
      "Le son retentit 1 min 30 après la création du panier, si personne ne s'en est occupé.",
    );
  });
});
