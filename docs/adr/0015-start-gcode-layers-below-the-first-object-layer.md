# 0015. Start G-code layers before the first object layer are exempt from the layer checks

**Status:** accepted; refines the ADR-0004 `variable-layer-height` and `marker-mismatch` checks; corrects an assumption in the ADR-0009 context; keeps the ADR-0003 layer definition; ADR-0019 adds the printer's Z offset to the `first_layer_height` fallback

## Context
Stock PrusaSlicer start G-code purges at a literal Z (MK3S: `G1 Z0.2 F720`), not at `[first_layer_height]` (RPT-013). ADR-0009 assumed the purge "extrudes at the first layer's Z", which holds only when `first_layer_height` is 0.2 mm. With a 0.3 mm first layer, motion analysis (ADR-0003) correctly makes the purge layer 0 at Z 0.2 and the first object layer layer 1 at Z 0.3, 0.1 mm higher. Validation exempted only layer 0 from the uniform-height check, so that 0.1 mm step raised `variable-layer-height` and blocked a valid file. The purge layer also has no `;LAYER_CHANGE` marker, so the marker count was off by one and `marker-mismatch` fired. Raising the first layer for adhesion is common, so this blocks real users.

## Decision
- Validation finds the first object layer: the first motion layer whose Z matches the first slicer layer marker, or `first_layer_height` from the slicer config when there are no markers. With neither, or no matching layer, it is layer 0, as before.
- The uniform-height check skips every layer up to and including the first object layer. Descending layers stay skipped as before.
- The marker cross-check compares markers against the motion layers from the first object layer on.
- Motion still defines every layer boundary (ADR-0003). The slicer data only names which motion layer is the first object layer, a default in the sense of ADR-0003, and never moves a boundary.
- Tier placement is unchanged: tier 0 goes before the first extruding move of the file, the purge (ADR-0009), whatever the purge Z.

## Consequences
- A uniform slice with a first layer above or below the purge Z passes with no `variable-layer-height` error and no `marker-mismatch` warning. The `first-layer-above-purge` fixture covers it.
- A genuine variable-layer-height slice still fails: only layers up to the first object layer are exempt.
- The report's layer count still includes the purge layer, because it is a motion layer.
- A file with neither markers nor `first_layer_height` keeps the old behaviour and can still be rejected when its first layer is above the purge Z.
- If the first marker's Z is wrong but matches a later motion layer, the exemption covers the layers below it. That needs a corrupt marker, and the marker check compares the rest.
