import { useMutation } from "@tanstack/react-query";
import { toast } from "react-hot-toast";
import { contactAPI } from "../apis/contact.api";
import { IAppelDTO, IAssignerDTO, ICorrigerTelephoneDTO, IRenommerDTO } from "../types/contact.type";
import { CANAL_LABEL, STATUT_META } from "../utils/crm-ui";
import { useInvalidateCrmQuery } from "./index.query";

export const useAssignerMutation = () => {
  const invalider = useInvalidateCrmQuery();
  return useMutation({
    mutationFn: (dto: IAssignerDTO) => contactAPI.assigner(dto),
    onSuccess: (r, dto) => {
      invalider();
      toast.success(
        dto.agent_id
          ? `${r.count} contact${r.count > 1 ? "s" : ""} assigné${r.count > 1 ? "s" : ""}`
          : `${r.count} contact${r.count > 1 ? "s" : ""} sans agent`,
      );
      // Clients déjà convertis laissés de côté, contacts confiés hors de l'équipe de leur campagne.
      if (r.message) toast(r.message, { duration: 8000 });
    },
    onError: (e: Error) => toast.error(e.message),
  });
};

export const useAppelMutation = () => {
  const invalider = useInvalidateCrmQuery();
  return useMutation({
    mutationFn: ({ id, dto }: { id: string; dto: IAppelDTO }) => contactAPI.appeler(id, dto),
    onSuccess: (r) => {
      invalider();
      toast.success(`Appel enregistré : ${STATUT_META[r.statut].label.toLowerCase()}`);
    },
    onError: (e: Error) => toast.error(e.message),
  });
};

export const useCouponMutation = () => {
  const invalider = useInvalidateCrmQuery();
  return useMutation({
    mutationFn: ({ id, offreId }: { id: string; offreId?: string }) => contactAPI.envoyerCoupon(id, offreId),
    onSuccess: (r) => {
      invalider();
      if (r.envoye) toast.success(`Coupon ${r.coupon.code} envoyé par ${CANAL_LABEL[r.canal]}`);
      else toast(`Coupon ${r.coupon.code} créé, mais aucun message n'est parti : dictez-le au client`, { icon: "⚠️", duration: 8000 });
    },
    onError: (e: Error) => toast.error(e.message),
  });
};

export const useRenvoyerCouponMutation = () => {
  const invalider = useInvalidateCrmQuery();
  return useMutation({
    mutationFn: (id: string) => contactAPI.renvoyerCoupon(id),
    onSuccess: (r) => {
      invalider();
      if (r.envoye) toast.success(`Coupon renvoyé par ${CANAL_LABEL[r.canal]}`);
      else toast("Aucun message n'est parti : dictez le code au client", { icon: "⚠️", duration: 8000 });
    },
    onError: (e: Error) => toast.error(e.message),
  });
};

/**
 * Prise d'un client de la file commune, au moment où l'agent compose son
 * numéro. Un collègue plus rapide l'a déjà pris : la file est rafraîchie et
 * l'agent passe au suivant.
 */
export const usePrendreMutation = () => {
  const invalider = useInvalidateCrmQuery();
  return useMutation({
    mutationFn: (id: string) => contactAPI.prendre(id),
    onSuccess: () => invalider(),
    onError: (e: Error & { status?: number }) => {
      toast.error(e.status === 409 ? `${e.message} : passez au suivant` : e.message);
      invalider();
    },
  });
};

/**
 * PRENDRE EN CHARGE un client de l'annuaire.
 *
 * Il commande déjà : le call center ne le travaille pas, et sa fiche ne
 * propose aucun geste. Ce bouton est la décision de s'en occuper — il passe
 * « à appeler » et entre dans la file de l'agent.
 */
export const usePrendreEnChargeMutation = () => {
  const invalider = useInvalidateCrmQuery();
  return useMutation({
    mutationFn: (id: string) => contactAPI.prendreEnCharge(id),
    onSuccess: () => {
      toast.success("Client pris en charge : il est dans votre file.");
      invalider();
    },
    onError: (e: Error) => toast.error(e.message),
  });
};

/**
 * Nommer un contact.
 *
 * Le serveur refuse de renommer un client qui a saisi son nom lui-même dans
 * l'application : son message est affiché tel quel, il dit exactement
 * pourquoi et quel nom est déjà en place.
 */
export const useRenommerMutation = () => {
  const invalider = useInvalidateCrmQuery();
  return useMutation({
    mutationFn: ({ id, dto }: { id: string; dto: IRenommerDTO }) => contactAPI.renommer(id, dto),
    onSuccess: () => invalider(),
    onError: (e: Error) => toast.error(e.message),
  });
};

/**
 * Corriger le numéro d'un contact sans compte.
 *
 * Pas de notification d'erreur ici : le composant affiche le refus sous la
 * saisie, et quand le numéro est déjà celui de quelqu'un, propose sa fiche.
 */
export const useCorrigerTelephoneMutation = () => {
  const invalider = useInvalidateCrmQuery();
  return useMutation({
    mutationFn: ({ id, dto }: { id: string; dto: ICorrigerTelephoneDTO }) => contactAPI.corrigerTelephone(id, dto),
    onSuccess: () => invalider(),
  });
};
