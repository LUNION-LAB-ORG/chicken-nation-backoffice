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
const JAUNE = "#FFD21F";
const NOIR = "#141414";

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

/** Chronomètre dessiné, celui que l'appli affiche sans illustration. */
function Chrono({ taille = 96 }: { taille?: number }) {
  return (
    <svg width={taille} height={taille} viewBox="0 0 96 96" aria-hidden>
      <path d="M14 30l-10-4 8 12-8 2 14 6" fill={JAUNE} />
      <path d="M82 28l10-6-6 13 8 1-13 8" fill={JAUNE} />
      <rect x="42" y="6" width="12" height="10" rx="3" fill="#CFC9BD" />
      <circle cx="48" cy="52" r="32" fill="#EFE9DC" stroke="#CFC9BD" strokeWidth="5" />
      <circle cx="48" cy="52" r="3" fill="#3A342B" />
      <path d="M48 52V30" stroke="#3A342B" strokeWidth="3" strokeLinecap="round" />
      <path d="M48 52l14 8" stroke={ROUGE} strokeWidth="3" strokeLinecap="round" />
    </svg>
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
        borderRadius: 8,
        padding: petit ? "2px 6px" : "3px 8px",
        lineHeight: 1.2,
        display: "inline-block",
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
  const fond = etat.backgroundColor || ORANGE;
  const fondBas = etat.backgroundColor || ROUGE;
  const texte = etat.textColor || "#FFFFFF";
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
            <div style={{ position: "absolute", inset: 0, background: "rgba(0,0,0,0.55)" }} />
            <div style={{ position: "absolute", left: 12, right: 12, top: 118 }}>
              <div style={{ borderRadius: "20px 20px 0 0", overflow: "hidden", aspectRatio: "2 / 1", background: fond }}>
                {apercus.popupImage || apercus.image ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={(apercus.popupImage || apercus.image) as string} alt="" style={{ width: "100%", height: "100%", objectFit: "cover" }} />
                ) : (
                  <div style={{ height: "100%", display: "flex", alignItems: "center", justifyContent: "center" }}>
                    <Chrono taille={72} />
                  </div>
                )}
              </div>
              <div style={{ background: "#fff", borderRadius: "0 0 20px 20px", padding: "14px 12px 12px", position: "relative" }}>
                <div
                  style={{
                    position: "absolute",
                    top: -2,
                    left: 14,
                    right: 14,
                    borderTop: "4px dotted #d9d5cf",
                  }}
                />
                <div style={{ fontWeight: 900, fontSize: 18, lineHeight: 1.05, textTransform: "uppercase", letterSpacing: -0.3 }}>{titre}</div>
                <div style={{ color: "#6b6b6b", fontSize: 11.5, marginTop: 6, lineHeight: 1.35 }}>{phrase}</div>
                <div
                  style={{
                    marginTop: 10,
                    height: 38,
                    borderRadius: 14,
                    background: `linear-gradient(90deg, ${ORANGE}, ${ROUGE})`,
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
              <div
                style={{
                  width: 38,
                  height: 38,
                  borderRadius: 19,
                  background: "#fff",
                  margin: "12px auto 0",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  fontSize: 18,
                }}
              >
                ×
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
                borderRadius: 16,
                boxShadow: "0 6px 18px rgba(0,0,0,0.18)",
                padding: "8px 8px",
                display: "flex",
                alignItems: "center",
                gap: 12,
              }}
            >
              <div style={{ position: "relative", background: ROUGE, borderRadius: 9, padding: "5px 12px 5px 7px", color: "#fff", fontWeight: 800, fontSize: 12, fontVariantNumeric: "tabular-nums", whiteSpace: "nowrap" }}>
                {reste}
                <span style={{ position: "absolute", right: -9, top: -6, width: 18, height: 18, borderRadius: 9, background: JAUNE, border: "2px solid #fff", transform: "rotate(18deg)" }} />
              </div>
              <div style={{ minWidth: 0, flex: 1 }}>
                <div style={{ fontWeight: 800, fontSize: 11.5, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{titre}</div>
                <div style={{ color: "#8a8a8a", fontSize: 10, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{sousLigne}</div>
              </div>
              <div style={{ width: 22, height: 22, borderRadius: 11, background: "#f1f1f1", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 12 }}>×</div>
            </div>
            <Onglets />
          </>
        )}

        {/* C. Page de l'offre */}
        {active === "PAGE" && (
          <div style={{ height: "100%", background: `linear-gradient(180deg, ${fond}, ${fondBas})`, color: texte }}>
            <div style={{ padding: "14px 14px 0" }}>
              <div style={{ fontSize: 16 }}>←</div>
              <div style={{ fontWeight: 900, fontSize: 21, lineHeight: 1.02, textTransform: "uppercase", marginTop: 8, letterSpacing: -0.4 }}>{titre}</div>
              <div style={{ fontSize: 11.5, marginTop: 6, lineHeight: 1.35, opacity: 0.95 }}>{phrase}</div>
            </div>
            <div style={{ height: 130, display: "flex", alignItems: "center", justifyContent: "center" }}>
              {apercus.illustration ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={apercus.illustration} alt="" style={{ height: 120, width: 120, objectFit: "contain" }} />
              ) : (
                <Chrono taille={110} />
              )}
            </div>
            <div style={{ margin: "0 10px", background: "#F6F4F0", borderRadius: 14, padding: 8, display: "flex", alignItems: "center", gap: 8, color: NOIR }}>
              <div style={{ width: 30, height: 30, borderRadius: 8, background: ROUGE, color: JAUNE, fontWeight: 900, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 14 }}>%</div>
              <div style={{ fontWeight: 800, fontSize: 11.5, flex: 1 }}>
                {offre?.code ? `Code promo : ${offre.code}` : (pastille ?? "Offre")}
              </div>
              {offre?.code && <div style={{ fontSize: 10, color: "#777", fontWeight: 700 }}>Copier</div>}
            </div>
            <div style={{ background: "#fff", borderRadius: "20px 20px 0 0", marginTop: 12, height: 200, padding: 12, color: NOIR }}>
              <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                <span style={{ fontSize: 11, color: "#777" }}>Encore</span>
                <PuceJaune>{reste}</PuceJaune>
              </div>
              <div style={{ display: "flex", gap: 8, marginTop: 10 }}>
                {[0, 1].map((i) => (
                  <div key={i} style={{ flex: 1, height: 90, borderRadius: 12, background: "#f1eee9", position: "relative" }}>
                    {pastille && (
                      <span style={{ position: "absolute", left: 6, top: 6 }}>
                        <PastillePrix texte={pastille} petit />
                      </span>
                    )}
                  </div>
                ))}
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
            <div style={{ background: NOIR, color: "#fff", padding: "20px 12px 22px", position: "relative", clipPath: "polygon(0 8px, 12% 0, 24% 8px, 100% 0, 100% calc(100% - 8px), 76% 100%, 64% calc(100% - 8px), 0 100%)" }}>
              <div style={{ position: "absolute", left: -30, bottom: -40, width: 160, height: 120, background: `radial-gradient(closest-side, ${etat.backgroundColor || ROUGE}, transparent)`, opacity: 0.75 }} />
              <div style={{ position: "relative", display: "flex", justifyContent: "space-between", gap: 8 }}>
                <div style={{ minWidth: 0 }}>
                  <div style={{ fontWeight: 900, fontSize: 15, lineHeight: 1.05, textTransform: "uppercase" }}>{titre}</div>
                  <div style={{ fontWeight: 700, fontSize: 9, textTransform: "uppercase", marginTop: 4, opacity: 0.9 }}>{phrase}</div>
                </div>
                <div style={{ textAlign: "right", flexShrink: 0 }}>
                  {apercus.illustration ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={apercus.illustration} alt="" style={{ height: 40, width: 40, objectFit: "contain", marginLeft: "auto" }} />
                  ) : (
                    <div style={{ width: 34, height: 26, borderRadius: 6, background: ROUGE, color: "#fff", fontWeight: 900, display: "flex", alignItems: "center", justifyContent: "center", marginLeft: "auto", transform: "rotate(8deg)" }}>%</div>
                  )}
                  <div style={{ background: "#fff", color: ROUGE, fontWeight: 900, fontSize: 11, borderRadius: 7, padding: "2px 7px", marginTop: 4, transform: "rotate(-3deg)", fontVariantNumeric: "tabular-nums", display: "inline-block" }}>{reste}</div>
                </div>
              </div>
              <div style={{ position: "relative", display: "flex", gap: 8, marginTop: 12 }}>
                {[0, 1].map((i) => (
                  <div key={i} style={{ flex: i === 0 ? "0 0 150px" : "0 0 150px" }}>
                    <div style={{ height: 80, borderRadius: 12, background: "#2c2c2c", position: "relative" }}>
                      {pastille && (
                        <span style={{ position: "absolute", left: 6, top: 6 }}>
                          <PastillePrix texte={pastille} petit />
                        </span>
                      )}
                    </div>
                    <div style={{ height: 8, width: 90, borderRadius: 4, background: "#3a3a3a", marginTop: 6 }} />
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
                    {fin && <PuceJaune>{reste}</PuceJaune>}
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
