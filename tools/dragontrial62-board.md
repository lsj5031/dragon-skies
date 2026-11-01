# Dragontrial62, bounded asset board

Developer research, not CG acceptance. Prepared local base: `87902ace65058960be163133266fb4e10e247465`.
Research receipts: evidence root `B/dragontrial62/{acquired-official,guiea-official}.json`.
Completed visual board: `/dragontrial62/board.html`. Default-OFF live sample:
`/src/assettrial/dragontrial62.html`. Actual local previews accompany the board.

| Candidate | Official source / author / rights / cost | Actual format, textures, rig, actions | Preview / compatibility / prior rejection |
| --- | --- | --- | --- |
| Simple 3D Dragon | [MattBas](https://opengameart.org/content/simple-3d-dragon-model), [CC-BY-SA-4.0](https://creativecommons.org/licenses/by-sa/4.0/), $0 | Acquired GLB, 2698 triangles, 65 bones, 16×16 palette atlas; Flying-loop, Idle-loop, Run-loop, Walk-loop. Exact source/hash: `public/assetreplacement52/PROVENANCE.json`. | Real local whole-rig trial: `?dragonAsset=whole52`. Broad wings and genuine authored flight. Previously rejected for flat unlit palette, simplistic anatomy, low close-up fidelity. Strongest acquired flight sample, not a replacement. |
| Cethiel's Dragon 3D | [Cethiel / Drummyfish](https://opengameart.org/content/cethiels-dragon-3d), [CC0](https://creativecommons.org/publicdomain/zero/1.0/), $0 | Acquired DAE/Blend/OBJ, 1262 triangles, 32 bones, 472×420 painted diffuse; idle/walk/attack/die, no flight. Exact source/hash: `public/dragon32-cethiel/PROVENANCE.json`. | [Actual local capture](../public/wingasset34/cethiel-whole.png). Prior reject: angular ground-pose, tiny folded wings, clipped matched face. No PBR maps. Not stronger than MattBas for flight. |
| Dragon (3D) | [Guillaume “GuieA_7” Englert](https://opengameart.org/content/dragon-3d), [CC-BY-SA-4.0](https://creativecommons.org/licenses/by-sa/4.0/), $0 | Official anonymous [ZIP](https://opengameart.org/sites/default/files/dragon.zip). Author: Blender 2.76, 2250 triangles, 1024×512 PNG/XCF, walk/two attacks/three idles/sleep/die. Local archive inspection pending, claims are not measured inventory. | Official [preview](https://opengameart.org/sites/default/files/dragon_0.jpg). Prior preview rejection: squat upright body and tiny wings, no flight listed. Download/inspection in this run will test archive viability, not infer it from snippets. |

LasquetiSpice's detailed three-motion-loop edition and 3DHaupt's baked-actions edition remain access-blocked in preserved candidate boards; no login or alternate-edition license substitution. Stanford is wingless/research-restricted and not an eligible production option. No paid or gated acquisition.

Share-alike and attribution apply to adapted CC-BY-SA assets. No claim that the independent game is thereby relicensed. Original author binaries stay unchanged. Planned sample is isolated/default-off, uses actual geometry and authored clips, and retains identical baseline camera/light/time. Flight/controller/collision/camera source and coastfinish61 remain untouched.

## Completed download and inspection

GuieA archive acquired unchanged, 10,132,498 bytes, SHA-256
`953fde637d27213eb59787f2e93a583ef84085495ef2cbf68558a9b58d34185a`.
Actual ZIP contains Blender 2.76, PNG and XCF. Deterministic DNA extraction
measures 1,183 vertices / 2,092 polygons / 2,252 triangles, rather than silently
repeating the author's rounded 2,250. PNG is 1024×512. The export is a STATIC
rest mesh, not evaluated modifiers, skinning or actions.

Actual new whole/face/wings renders were inspected. GuieA's painted scales are
clearer than Cethiel/MattBas, but its tiny wings, upright bulky body and clipped
matched face reject it as a flight replacement. MattBas's real flight deforms
actual skinned vertices; warm PBR does not repair its simplistic skull/body
or produce richer membranes. Retain the original. No qualified replacement.
