# Extracted authored rest wings, experimental

Design: Cethiel. Model, texture, rig and animation: Drummyfish.
License: **CC0-1.0**.

Official author distribution: https://opengameart.org/content/cethiels-dragon-3d
Archive: https://opengameart.org/sites/default/files/dragon_oga.zip
License: https://creativecommons.org/publicdomain/zero/1.0/

The unchanged acquired archive, license evidence and exact original member
hashes remain in `../dragon32-cethiel/PROVENANCE.json` and `ATTRIBUTION.md`.
No new acquisition, login, agreement, install or spending was needed.

`wings.json` is an adaptation of the genuine weighted `dragon.dae` mesh.
Each side contains all 41 original faces whose three vertices have a majority
weight on that side's authored wing joints. This extracts the complete folded
wing lobe, not the body. The one triangular shoulder attachment opening is
closed by one explicitly identified added triangle. Source vertex IDs, face IDs,
unaltered positions/UVs, author normals and original skin weights are retained.
Each resulting lobe is a closed connected genus-zero surface: 23 welded
vertices, 63 edges, 42 triangles, no boundary/non-manifold edges.

Reproduce with `python3 tools/authoredwing50-extract.py` from the repository.
The output embeds SHA-256 hashes of the original mesh and texture.
The runtime uses a uniform 12x fit, maps Z-up to Y-up and anchors the root to
each original dragon shoulder. It does not substitute the original body.

This is a **rest-only developer trial**, not an authored flight animation.
At wingFold >= 0.96 the acquired folded wings replace the rendering of only
the original wings. Below that threshold the complete original flight wing
rendering returns. This discrete handoff is a known limitation, not a smooth
unfolding claim. Original wing meshes remain in the unchanged collision cover.
The added visual wings have no complete actor collision adapter.
**Experimental, no safety or CG acceptance. Not shipped in production.**
