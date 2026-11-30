/**
 * Fin de la promotion d'un plat (30/11) : passage entre la date du serveur
 * (ISO) et la saisie d'un champ « datetime-local », à l'heure de l'appareil.
 */
const deux = (n: number) => String(n).padStart(2, "0");

export function isoVersSaisie(iso: string | null | undefined): string {
  if (!iso) return "";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  return `${d.getFullYear()}-${deux(d.getMonth() + 1)}-${deux(d.getDate())}T${deux(d.getHours())}:${deux(d.getMinutes())}`;
}

/** Saisie vers ISO ; vide ou illisible : rien (sans fin). */
export function saisieVersIso(saisie: string | null | undefined): string | null {
  if (!saisie) return null;
  const d = new Date(saisie);
  return Number.isNaN(d.getTime()) ? null : d.toISOString();
}
