// @ts-nocheck -- lancé par `bun test` (intégré à Bun) : ses types ne sont pas installés dans le backoffice.
/**
 * Délai des relances : 1 min 30 depuis le 28/11 (3 min avant). Le serveur le
 * règle à la demi-minute ; l'écran ne doit jamais lire « 1.5 min ».
 *
 * Depuis le 03/12, ce délai ne retarde plus que le SON : un panier s'affiche
 * avec ses actions dès sa création, et le son retentit après le délai si
 * personne ne s'en occupe. Il se règle dans Paramètres, Vente, Relances.
 */
import { describe, expect, test } from 'bun:test';
import { REGLES_PAR_DEFAUT } from '../../constantes/relance.constante';
import { delaiLisible, groupesASonner, reglesDe, resteAvantSon, sonEnAttente, texteDelaiSon } from '../relance';

describe('délai des relances', () => {
  test('se lit en minutes et secondes', () => {
    expect(delaiLisible(1.5)).toBe('1 min 30');
    expect(delaiLisible(2.5)).toBe('2 min 30');
    expect(delaiLisible(3)).toBe('3 min');
    expect(delaiLisible(1)).toBe('1 min');
    expect(delaiLisible(0.5)).toBe('30 s');
  });

  test('sans réponse du serveur : le défaut, 1 min 30', () => {
    expect(REGLES_PAR_DEFAUT.delai_minutes).toBe(1.5);
    expect(delaiLisible(reglesDe(null).delai_minutes)).toBe('1 min 30');
  });

  test('le délai reçu du serveur prime sur le défaut', () => {
    const regles = reglesDe({ regles: { delai_minutes: 3, duree_prise_minutes: 10, rappel_minutes: 5, fenetre_heures: 3 } });
    expect(delaiLisible(regles.delai_minutes)).toBe('3 min');
  });
});

describe('son des relances (03/12)', () => {
  const T = Date.parse('2026-12-03T12:00:00.000Z');
  const groupe = (surcharge = {}) => ({ etat: 'A_RELANCER', son_le: null, ...surcharge });

  test('ce que l’onglet en dit : le délai, ou « dès la commande » à 0', () => {
    expect(texteDelaiSon(1.5)).toBe("Le son retentit 1 min 30 après la commande si personne ne s'en occupe.");
    expect(texteDelaiSon(5)).toBe("Le son retentit 5 min après la commande si personne ne s'en occupe.");
    expect(texteDelaiSon(0)).toBe('Le son retentit dès la commande.');
  });

  test('son en attente : à relancer, avec un son prévu plus tard', () => {
    expect(sonEnAttente(groupe({ son_le: '2026-12-03T12:01:00.000Z' }), T)).toBe(true);
    // L'heure est passée, le son est dû.
    expect(sonEnAttente(groupe({ son_le: '2026-12-03T11:59:00.000Z' }), T)).toBe(false);
    expect(sonEnAttente(groupe(), T)).toBe(false);
  });

  test('serveur plus ancien (champ absent), groupe pris, date illisible : jamais en attente', () => {
    expect(sonEnAttente({ etat: 'A_RELANCER' }, T)).toBe(false);
    expect(sonEnAttente({ etat: 'PRIS', son_le: '2026-12-03T12:01:00.000Z' }, T)).toBe(false);
    expect(sonEnAttente(groupe({ son_le: 'bientôt' }), T)).toBe(false);
  });

  test('temps restant avant le son : à dix secondes près, jamais plus que le délai réglé', () => {
    expect(resteAvantSon('2026-12-03T12:01:30.000Z', T)).toBe('1 min 30');
    // Horloge de l'écran en retard de quelques secondes : toujours « 1 min 30 », pas « 1 min 40 ».
    expect(resteAvantSon('2026-12-03T12:01:38.000Z', T)).toBe('1 min 30');
    expect(resteAvantSon('2026-12-03T12:01:14.000Z', T)).toBe('1 min 10');
    expect(resteAvantSon('2026-12-03T12:01:00.000Z', T)).toBe('1 min');
    expect(resteAvantSon('2026-12-03T12:00:35.000Z', T)).toBe('30 s');
    expect(resteAvantSon('2026-12-03T12:00:10.000Z', T)).toBe('10 s');
    expect(resteAvantSon('2026-12-03T12:00:04.000Z', T)).toBe('quelques secondes');
    expect(resteAvantSon('2026-12-03T11:59:59.000Z', T)).toBe('quelques secondes');
    expect(resteAvantSon('bientôt', T)).toBe('quelques secondes');
  });

  test('rappel sonore : seulement les groupes à relancer dont le son est dû', () => {
    const du = groupe({ cle: 'du' });
    const attend = groupe({ cle: 'attend', son_le: '2026-12-03T12:01:00.000Z' });
    const pris = { cle: 'pris', etat: 'PRIS', son_le: null };
    expect(groupesASonner([du, attend, pris], T).map((g) => g.cle)).toEqual(['du']);
    // Une minute plus tard, le son du second est dû.
    expect(groupesASonner([du, attend, pris], T + 60_000).map((g) => g.cle)).toEqual(['du', 'attend']);
    expect(groupesASonner(undefined, T)).toEqual([]);
  });
});
