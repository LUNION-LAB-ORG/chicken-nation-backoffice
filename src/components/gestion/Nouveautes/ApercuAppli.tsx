"use client";

/**
 * APERÇU DANS L'APPLI (« À la une », 30/11). Dessine, dans un cadre de
 * téléphone, ce que la nouveauté donnera à chaque endroit choisi : fenêtre à
 * l'ouverture, bandeau à compte à rebours, page de l'offre, bloc « Offres du
 * moment », bannière, pastille. Mêmes proportions et mêmes couleurs que les
 * écrans de l'appli (`app/src/features/marketing/a-la-une`).
 *
 * Les couleurs sont écrites en `style` : c'est l'écran de l'appli, il ne suit
 * pas le thème sombre du back-office.
 */
import React, { useEffect, useState } from "react";
import type { Emplacement } from "../../../../features/news/types/news.types";
import type { ChampImage, EtatFormulaire } from "../../../../features/news/utils/mise-en-avant";

interface Props {
  etat: EtatFormulaire;
  apercus: Record<ChampImage, string | null>;
  /** Offre choisie : sa pastille, son code, sa fin. */
  offre: { pastille: string; code: string | null; fin: string | null } | null;
}

const ORANGE = "#F17922";
const ROUGE = "#E8431F";
/** La sauce de l'accueil de l'appli. */
const SAUCE = "#FDA404";
const NOIR = "#141414";
/** Fond du bloc « Offres du moment » : un brun très sombre. */
const BRAISE = "#1F1611";
const CREME = "#FFF6EA";

const VUES: { valeur: Emplacement | "PAGE"; libelle: string }[] = [
  { valeur: "OPENING_POPUP", libelle: "Fenêtre" },
  { valeur: "COUNTDOWN_BAR", libelle: "Bandeau" },
  { valeur: "PAGE", libelle: "Page de l'offre" },
  { valeur: "OFFERS_BLOCK", libelle: "Bloc" },
  { valeur: "BANNER", libelle: "Bannière" },
  { valeur: "DISH_BADGE", libelle: "Pastille" },
];

const deux = (n: number) => String(n).padStart(2, "0");

/** Temps restant, comme dans l'appli : « 2 j 04 h », « 05:12:33 », « 12:33 ». */
function tempsRestant(fin: string | null, maintenant: number): string {
  if (!fin) return "02:14:36";
  const reste = Math.max(0, Math.floor((new Date(fin).getTime() - maintenant) / 1000));
  const jours = Math.floor(reste / 86400);
  const h = Math.floor((reste % 86400) / 3600);
  const m = Math.floor((reste % 3600) / 60);
  const s = reste % 60;
  if (jours > 0) return `${jours} j ${deux(h)} h`;
  if (h > 0) return `${deux(h)}:${deux(m)}:${deux(s)}`;
  return `${deux(m)}:${deux(s)}`;
}

/** La flamme à cadran : ce que l'appli dessine quand aucune illustration n'est envoyée. */
function Flamme({ taille = 96, cadran = true }: { taille?: number; cadran?: boolean }) {
  return (
    <svg width={taille} height={taille} viewBox="0 0 200 200" aria-hidden>
      <path d="M104 6 C112 40 164 66 164 126 C164 166 136 194 100 194 C64 194 36 166 36 126 C36 102 48 86 60 72 C62 92 72 100 80 96 C76 62 88 28 104 6 Z" fill={ROUGE} />
      <path d="M102 44 C110 70 150 92 150 132 C150 164 128 186 100 186 C72 186 50 164 50 132 C50 116 58 104 66 96 C70 110 80 114 86 110 C84 86 92 62 102 44 Z" fill={ORANGE} />
      <path d="M100 88 C106 104 134 118 134 142 C134 164 119 180 100 180 C81 180 66 164 66 142 C66 132 71 124 77 118 C80 127 87 129 91 126 C89 112 93 99 100 88 Z" fill={SAUCE} />
      {cadran && (
        <>
          <circle cx="100" cy="142" r="27" fill="#FFF8EC" />
          <path d="M100 142V127" stroke="#3A2A1E" strokeWidth="4" strokeLinecap="round" />
          <path d="M100 142l13 7" stroke={ROUGE} strokeWidth="4" strokeLinecap="round" />
          <circle cx="100" cy="142" r="4" fill="#3A2A1E" />
        </>
      )}
    </svg>
  );
}

/** La sauce qui coule, comme sous l'en-tête de l'accueil. */
function Coulure({ couleur = SAUCE, hauteur = 34 }: { couleur?: string; hauteur?: number }) {
  return (
    <svg width="100%" height={hauteur} viewBox="0 0 390 62" preserveAspectRatio="none" aria-hidden style={{ display: "block" }}>
      <path
        d="M0 0H390V10L377 10C377 27 377 40 362 40C347 40 347 27 347 10L329 10C329 18 329 24 318 24C307 24 307 18 307 10L289 10C289 35 289 56 272 56C255 56 255 35 255 10L232 10C232 17 232 22 222 22C212 22 212 17 212 10L190 10C190 24 190 36 176 36C162 36 162 24 162 10L136 10C136 39 136 62 124 62C112 62 112 39 112 10L89 10C89 20 89 28 74 28C59 28 59 20 59 10L39 10C39 30 39 46 28 46C17 46 17 30 17 10L0 10Z"
        fill={couleur}
      />
    </svg>
  );
}

/** Étiquette du temps restant : penchée, une flamme et les chiffres. */
function EtiquetteTemps({ texte, taille = 11 }: { texte: string; taille?: number }) {
  return (
    <span
      style={{
        display: "inline-flex",
        alignItems: "center",
        gap: 2,
        background: "#FFE45C",
        color: ROUGE,
        fontWeight: 900,
        fontSize: taille,
        borderRadius: taille * 0.55,
        padding: `1px ${Math.round(taille * 0.55)}px`,
        transform: "rotate(-3deg)",
        fontVariantNumeric: "tabular-nums",
        whiteSpace: "nowrap",
      }}
    >
      <Flamme taille={taille + 2} cadran={false} />
      {texte}
    </span>
  );
}

function PastillePrix({ texte, petit = false }: { texte: string; petit?: boolean }) {
  return (
    <span
      style={{
        background: ROUGE,
        color: "#fff",
        fontWeight: 900,
        fontSize: petit ? 11 : 14,
        borderRadius: 9,
        border: "2px solid #fff",
        padding: petit ? "1px 6px" : "2px 8px",
        lineHeight: 1.2,
        display: "inline-block",
        transform: "rotate(-4deg)",
      }}
    >
      {texte}
    </span>
  );
}

function PuceJaune({ children }: { children: React.ReactNode }) {
  return (
    <span
      style={{
        background: "#FFE45C",
        color: ROUGE,
        fontWeight: 800,
        fontSize: 9,
        borderRadius: 5,
        padding: "1px 5px",
        display: "inline-block",
        fontVariantNumeric: "tabular-nums",
      }}
    >
      {children}
    </span>
  );
}

export default function ApercuAppli({ etat, apercus, offre }: Props) {
  const [vue, setVue] = useState<Emplacement | "PAGE">("OPENING_POPUP");
  const [maintenant, setMaintenant] = useState(() => Date.now());

  useEffect(() => {
    const minuterie = setInterval(() => setMaintenant(Date.now()), 1000);
    return () => clearInterval(minuterie);
  }, []);

  // La page de l'offre n'existe que pour une offre : une annonce libre ouvre son lien.
  const proposees = VUES.filter((v) =>
    v.valeur === "PAGE" ? etat.offerType !== "NONE" : etat.placements.includes(v.valeur as Emplacement),
  );
  const active = proposees.some((v) => v.valeur === vue) ? vue : (proposees[0]?.valeur ?? null);

  const titre = etat.title.trim() || "Titre de la nouveauté";
  const phrase = etat.content.trim() || "La phrase qui accompagne le titre.";
  const bouton = etat.buttonLabel.trim() || (etat.offerType === "NONE" ? "Découvrir" : "Voir l'offre");
  const pastille = offre?.pastille ?? null;
  const fin = etat.endsAt ? new Date(etat.endsAt).toISOString() : (offre?.fin ?? null);
  const reste = tempsRestant(fin, maintenant);
  const fond = etat.backgroundColor || SAUCE;
  const fondBas = etat.backgroundColor || ORANGE;
  const texte = etat.textColor || (etat.backgroundColor ? "#FFFFFF" : NOIR);
  const sousLigne = offre?.code ? `avec le code ${offre.code}` : phrase;

  const cadre: React.CSSProperties = {
    width: 260,
    height: 500,
    borderRadius: 30,
    border: "6px solid #1f1f1f",
    background: "#fff",
    overflow: "hidden",
    position: "relative",
    margin: "0 auto",
    fontFamily: "Urbanist, system-ui, sans-serif",
    color: NOIR,
  };

  const Accueil = ({ sombre = false }: { sombre?: boolean }) => (
    <div style={{ padding: 12, opacity: sombre ? 0.9 : 1 }}>
      <div style={{ height: 10, width: 90, borderRadius: 5, background: "#e9e6e1" }} />
      <div style={{ height: 78, borderRadius: 14, background: "#f1eee9", marginTop: 10 }} />
      <div style={{ display: "flex", gap: 8, marginTop: 10 }}>
        {[0, 1, 2, 3].map((i) => (
          <div key={i} style={{ flex: 1, height: 44, borderRadius: 12, background: "#f1eee9" }} />
        ))}
      </div>
      <div style={{ display: "flex", gap: 8, marginTop: 10 }}>
        {[0, 1].map((i) => (
          <div key={i} style={{ flex: 1, height: 120, borderRadius: 14, background: "#f1eee9" }} />
        ))}
      </div>
      <div style={{ height: 90, borderRadius: 14, background: "#f1eee9", marginTop: 10 }} />
    </div>
  );

  const Onglets = () => (
    <div
      style={{
        position: "absolute",
        left: 0,
        right: 0,
        bottom: 0,
        height: 44,
        background: "#fff",
        borderTop: "1px solid #eee",
        display: "flex",
        alignItems: "center",
        justifyContent: "space-around",
      }}
    >
      {[0, 1, 2, 3].map((i) => (
        <div key={i} style={{ width: 18, height: 18, borderRadius: 6, background: i === 0 ? ORANGE : "#ddd" }} />
      ))}
    </div>
  );

  return (
    <div>
      <p className="text-sm font-semibold text-gray-900">Aperçu dans l&apos;appli</p>
      <div className="flex flex-wrap gap-1.5 mt-2 mb-3">
        {proposees.map((v) => (
          <button
            key={v.valeur}
            type="button"
            onClick={() => setVue(v.valeur)}
            aria-pressed={active === v.valeur}
            className={`px-2.5 py-1 rounded-full text-[11px] font-medium border cursor-pointer transition-colors ${
              active === v.valeur ? "border-[#F17922] bg-orange-50 text-[#F17922]" : "border-gray-200 text-gray-600 hover:border-gray-300"
            }`}
          >
            {v.libelle}
          </button>
        ))}
      </div>

      {active === null && (
        <p className="text-xs text-gray-500 mb-3">Choisissez un endroit où l&apos;afficher pour voir l&apos;aperçu.</p>
      )}
      <div style={{ ...cadre, display: active === null ? "none" : undefined }} aria-label={`Aperçu : ${VUES.find((v) => v.valeur === active)?.libelle ?? ""}`}>
        {/* A. Fenêtre à l'ouverture */}
        {active === "OPENING_POPUP" && (
          <>
            <Accueil sombre />
            <div style={{ position: "absolute", inset: 0, background: "rgba(20,12,6,0.66)" }} />
            <div style={{ position: "absolute", left: 12, right: 12, top: 110, borderRadius: 20, overflow: "hidden", background: "#fff" }}>
              <div style={{ position: "relative", aspectRatio: "2 / 1", background: `linear-gradient(180deg, ${fond}, ${fondBas})` }}>
                {apercus.popupImage || apercus.image ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={(apercus.popupImage || apercus.image) as string} alt="" style={{ width: "100%", height: "100%", objectFit: "cover" }} />
                ) : (
                  <div style={{ height: "100%", display: "flex", alignItems: "center", justifyContent: "center" }}>
                    <Flamme taille={84} />
                  </div>
                )}
                {fin && (
                  <span style={{ position: "absolute", left: 8, top: 8 }}>
                    <EtiquetteTemps texte={reste} taille={10} />
                  </span>
                )}
                <div style={{ position: "absolute", right: 8, top: 8, width: 24, height: 24, borderRadius: 12, background: "#fff", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 14 }}>×</div>
              </div>
              <div style={{ marginBottom: -16, position: "relative", zIndex: 2 }}>
                <Coulure couleur={fond} hauteur={22} />
              </div>
              <div style={{ padding: "22px 14px 14px" }}>
                <div style={{ fontWeight: 900, fontSize: 18, lineHeight: 1.05, textTransform: "uppercase", letterSpacing: -0.3 }}>{titre}</div>
                <div style={{ color: "#6b6b6b", fontSize: 11.5, marginTop: 6, lineHeight: 1.35 }}>{phrase}</div>
                <div
                  style={{
                    marginTop: 12,
                    height: 38,
                    borderRadius: 19,
                    background: `linear-gradient(90deg, ${ORANGE}, #FA6345)`,
                    color: "#fff",
                    fontWeight: 700,
                    fontSize: 12.5,
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                  }}
                >
                  {bouton}
                </div>
              </div>
            </div>
          </>
        )}

        {/* B. Bandeau à compte à rebours */}
        {active === "COUNTDOWN_BAR" && (
          <>
            <Accueil />
            <div
              style={{
                position: "absolute",
                left: 8,
                right: 8,
                bottom: 52,
                background: "#fff",
                borderRadius: 18,
                boxShadow: "0 6px 18px rgba(58,29,5,0.22)",
                padding: 6,
                display: "flex",
                alignItems: "center",
                gap: 8,
              }}
            >
              <div style={{ width: 32, height: 32, borderRadius: 16, background: `linear-gradient(135deg, ${SAUCE}, #F58A1F)`, display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
                <Flamme taille={26} cadran={false} />
              </div>
              <div style={{ minWidth: 0, flex: 1 }}>
                <div style={{ fontWeight: 800, fontSize: 11.5, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{titre}</div>
                <div style={{ fontSize: 10, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis", color: "#8a8a8a" }}>
                  <span style={{ color: ROUGE, fontWeight: 900, fontVariantNumeric: "tabular-nums" }}>{reste}</span> {sousLigne}
                </div>
              </div>
              <div style={{ width: 22, height: 22, borderRadius: 11, background: "#F4F1EC", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 12, flexShrink: 0 }}>×</div>
            </div>
            <Onglets />
          </>
        )}

        {/* C. Page de l'offre */}
        {active === "PAGE" && (
          <div style={{ height: "100%", background: "#fff" }}>
            <div style={{ background: `linear-gradient(180deg, ${fond}, ${fondBas})`, color: texte, paddingBottom: 14 }}>
              <div style={{ padding: "14px 14px 0" }}>
                <div style={{ fontSize: 16 }}>←</div>
                <div style={{ fontWeight: 900, fontSize: 21, lineHeight: 1.02, textTransform: "uppercase", marginTop: 6, letterSpacing: -0.4 }}>{titre}</div>
                <div style={{ fontSize: 11.5, marginTop: 6, lineHeight: 1.35, opacity: 0.95 }}>{phrase}</div>
              </div>
              <div style={{ height: 124, display: "flex", alignItems: "center", justifyContent: "center" }}>
                {apercus.illustration ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={apercus.illustration} alt="" style={{ height: 116, width: 116, objectFit: "contain" }} />
                ) : (
                  <Flamme taille={118} />
                )}
              </div>
              <div style={{ margin: "0 10px", background: CREME, border: `2px dashed ${ROUGE}`, borderRadius: 14, padding: "7px 10px", display: "flex", alignItems: "center", gap: 8, color: NOIR }}>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ fontSize: 9, color: "#8A6A4F" }}>{offre?.code ? "Code promo, à saisir au moment de payer" : "Appliquée toute seule à votre commande"}</div>
                  <div style={{ fontWeight: 900, fontSize: offre?.code ? 17 : 14, letterSpacing: offre?.code ? 1 : 0 }}>{offre?.code ?? pastille ?? "Offre"}</div>
                </div>
                {offre?.code && <div style={{ background: NOIR, color: "#fff", fontSize: 10, fontWeight: 700, borderRadius: 11, padding: "4px 9px" }}>Copier</div>}
              </div>
            </div>
            <div style={{ marginBottom: -22, position: "relative", zIndex: 2 }}>
              <Coulure couleur={fondBas} hauteur={30} />
            </div>
            <div style={{ padding: "30px 12px 12px", color: NOIR }}>
              {fin && (
                <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                  <span style={{ fontSize: 11, color: "#777" }}>Il reste</span>
                  <EtiquetteTemps texte={reste} taille={12} />
                </div>
              )}
              <div style={{ height: 96, borderRadius: 14, background: "#f1eee9", position: "relative", marginTop: 12 }}>
                {pastille && (
                  <span style={{ position: "absolute", left: 6, top: 6 }}>
                    <PastillePrix texte={pastille} petit />
                  </span>
                )}
              </div>
            </div>
          </div>
        )}

        {/* E. Bloc « Offres du moment » */}
        {active === "OFFERS_BLOCK" && (
          <>
            <div style={{ padding: 12 }}>
              <div style={{ height: 60, borderRadius: 14, background: "#f1eee9" }} />
            </div>
            <div style={{ background: BRAISE, color: "#fff", margin: "0 8px", borderRadius: 20, overflow: "hidden", position: "relative", paddingBottom: 16 }}>
              <div style={{ position: "absolute", left: -30, bottom: -40, width: 170, height: 130, background: `radial-gradient(closest-side, ${etat.backgroundColor || ROUGE}, transparent)`, opacity: 0.6 }} />
              <Coulure couleur={etat.backgroundColor || SAUCE} hauteur={36} />
              <div style={{ position: "relative", display: "flex", justifyContent: "space-between", gap: 8, padding: "0 12px", marginTop: -8 }}>
                <div style={{ minWidth: 0 }}>
                  <div style={{ fontWeight: 900, fontSize: 15, lineHeight: 1.08, textTransform: "uppercase" }}>{titre}</div>
                  <div style={{ fontSize: 10, marginTop: 4, opacity: 0.82, lineHeight: 1.3 }}>{phrase}</div>
                  <div style={{ display: "flex", alignItems: "center", gap: 8, marginTop: 8 }}>
                    {fin && <EtiquetteTemps texte={reste} taille={10} />}
                    <span style={{ background: "rgba(255,255,255,0.14)", borderRadius: 9, fontSize: 9, fontWeight: 700, padding: "3px 7px", whiteSpace: "nowrap" }}>{bouton} →</span>
                  </div>
                </div>
                <div style={{ flexShrink: 0 }}>
                  {apercus.illustration ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={apercus.illustration} alt="" style={{ height: 54, width: 54, objectFit: "contain" }} />
                  ) : (
                    <Flamme taille={58} />
                  )}
                </div>
              </div>
              <div style={{ position: "relative", display: "flex", gap: 8, marginTop: 12, paddingLeft: 12 }}>
                {[0, 1].map((i) => (
                  <div key={i} style={{ flex: "0 0 140px" }}>
                    <div style={{ height: 78, borderRadius: 12, background: "#33261D", position: "relative" }}>
                      {pastille && (
                        <span style={{ position: "absolute", left: 6, top: 6 }}>
                          <PastillePrix texte={pastille} petit />
                        </span>
                      )}
                    </div>
                    <div style={{ height: 8, width: 90, borderRadius: 4, background: "#3d2f25", marginTop: 6 }} />
                  </div>
                ))}
              </div>
            </div>
          </>
        )}

        {/* Bannière d'accueil */}
        {active === "BANNER" && (
          <div style={{ padding: 12 }}>
            <div style={{ height: 10, width: 90, borderRadius: 5, background: "#e9e6e1" }} />
            <div style={{ borderRadius: 14, overflow: "hidden", aspectRatio: "2.5 / 1", background: "#f1eee9", marginTop: 10 }}>
              {apercus.image && (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={apercus.image} alt="" style={{ width: "100%", height: "100%", objectFit: "cover" }} />
              )}
            </div>
            <div style={{ display: "flex", gap: 8, marginTop: 10 }}>
              {[0, 1, 2, 3].map((i) => (
                <div key={i} style={{ flex: 1, height: 44, borderRadius: 12, background: "#f1eee9" }} />
              ))}
            </div>
          </div>
        )}

        {/* D. Pastille sur les plats */}
        {active === "DISH_BADGE" && (
          <div style={{ padding: 12 }}>
            <div style={{ fontWeight: 800, fontSize: 13 }}>Nos plats</div>
            {[0, 1].map((i) => (
              <div key={i} style={{ marginTop: 10 }}>
                <div style={{ height: 120, borderRadius: 14, background: "#f1eee9", position: "relative" }}>
                  <div style={{ position: "absolute", left: 8, top: 8, display: "flex", flexDirection: "column", gap: 3, alignItems: "flex-start" }}>
                    <PastillePrix texte={pastille ?? "Promo"} />
                    {offre?.code && <PuceJaune>{offre.code}</PuceJaune>}
                    {fin && <EtiquetteTemps texte={reste} taille={9} />}
                  </div>
                </div>
                <div style={{ height: 9, width: 120, borderRadius: 4, background: "#e9e6e1", marginTop: 6 }} />
              </div>
            ))}
          </div>
        )}
      </div>
      <p className="text-[11px] text-gray-400 mt-2 text-center">Dessin de principe. Les plats et le décor sont des exemples.</p>
    </div>
  );
}
