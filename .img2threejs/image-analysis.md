# Image analysis — VITApex constellation mark

Reference: `reference/vitapex-hero-ref.jpg` (1376×768, AI-generated mockup of a monitor showing a hero).
Subject of reconstruction: the **V constellation mark** on the monitor screen (not the monitor).

## L1 Identification
- Work type: constellation logo mark (node–edge graph of emissive points + light filaments).
- Classification: planar emissive graphic / scene object. primaryDomain: `object`. Confidence 0.95.

## L2 Form & silhouette
- Bounding footprint ≈ 740×250 px in image space (x 324→1065, y 174→420), aspect ≈ 3:1.
- Approximately bilateral about the vertical axis through the apex (x≈688), but NOT exact:
  right wing is offset higher/longer (asymmetric ornament). Shape language: geometric.
- Core: a "V" formed by two nested chevrons converging at a single bottom apex star,
  with a small inverted triangle (with centroid node) floating inside the upper V opening.

## L3 Decomposition
- Macro: `v-core` (outer chevron + inner chevron + apex), `inner-triangle`, `wing-left`, `wing-right`, `starfield`.
- Meso: star nodes (4-point sparkle, 3 size tiers), filament edges (thin straight lines), halo glow.
- Micro: sparkle cross-flare per hero node, faint background dust stars (≈20), top-edge purple light bar of screen (context, not reconstructed).

## L4 Node list (image px, origin top-left) — tier: H=hero sparkle, M=medium sparkle, d=dot
| id | x | y | tier |
|---|---|---|---|
| apex | 688 | 420 | H |
| vL | 550 | 187 | H |
| vR2 | 760 | 217 | H |
| vRtop | 825 | 186 | d |
| inL | 613 | 215 | d |
| inBot | 688 | 345 | d |
| armL | 621 | 305 | d |
| armR | 770 | 283 | d |
| inR | 786 | 254 | d |
| triTL | 641 | 186 | d |
| triTR | 734 | 186 | d |
| triC | 688 | 213 | d |
| triB | 688 | 267 | d |
| wL1 | 470 | 272 | M |
| wL2 | 365 | 405 | M |
| wL3 | 324 | 243 | d |
| wL4 | 536 | 368 | d |
| wR1 | 933 | 174 | M |
| wR2 | 871 | 257 | d |
| wR3 | 877 | 363 | M |
| wR4 | 946 | 299 | M |
| wR5 | 1065 | 331 | d |

Edges: wL3–wL1, wL1–wL2, wL1–wL4, wL4–armL, vL–inL, inL–armL, inL–inBot, vL–armL, armL–apex,
inBot–vR2, vR2–vRtop, vRtop–armR, armR–apex, vR2–apex, triTL–triTR, triTR–triB, triB–triTL,
triC–triTL, triC–triTR, triC–triB, triTR–vR2, inR–wR2, wR2–wR1, armR–wR3, wR3–wR4, wR4–wR5.
Spatial: all nodes coplanar (z≈0) in the source; depth is free for the 3D rebuild (inference).

## L5/L6 Materials & colour
- Nodes: emissive, no albedo; core near-white lavender (#F3E8FF), falloff halo vivid violet (#A855F7 → #7C3AED), additive.
- Edges: emissive thin lines, lavender (#C4B5FD) at ~50–70% opacity, faint bloom.
- Background: near-black with a deep violet radial vignette (#0B0614 → #000).
- Hero CTA pill: violet gradient #7C3AED → #A855F7 with outer glow (UI, not 3D).

## Hidden by single view
- No depth information: the source is a flat 2D graphic. Z-depth, parallax layering and rear view
  are invented (stylized), stated explicitly. Fidelity target = front-view silhouette/topology match.
