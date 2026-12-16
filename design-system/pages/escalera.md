# Escalera (hierarchy tab) — page overrides

Redesign 2026-07-09 (Sergi: "más visual y minimalista, como el Panel");
header visual replaced 2026-07-11 (Sprint 11, Sergi: donut/anillo de progreso).
Layout: header → `LadderRing` (signature visual: the five levels as segments
of one ring, current percent or step in the center) → `CurrentLevelHero`
(accent hero, Dashboard idiom) → "El camino completo" compact rows →
edit form. The methodology copy lives inside the expandable rows.

## Sanctioned override: second (small) accent element

MASTER's hard rule says the current level card is the only big orange
element per screen. On this page the **current segment of `LadderRing` is
also `accent`**: it is the "you are here" pin for the same level as the
hero directly below it — one concept, one region, rendered twice at two
scales. Completed segments are `accentSoft`, locked segments
`backgroundSelected`; the accent fill covers the current segment's measured
progress only (whole segment when the level has no measurable ratio — the
center then shows the step position, never an invented percent; rules in
`core/hierarchy/ring.ts`).

Do not add further accent surfaces to this screen.
