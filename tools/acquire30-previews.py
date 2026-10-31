"""Acquire only CC-BY author previews from archived official metadata, not meshes.

Research uses Tinyfish search/fetch; this script only downloads the selected
redistributable image assets. No login, viewer extraction or archive bypass.
"""
import hashlib
import json
from pathlib import Path
import sys
import urllib.request

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / "public/assettrial-acquire30"
evidence = Path(sys.argv[1]).resolve()
OUT.mkdir(parents=True, exist_ok=True)


def digest(data):
    return hashlib.sha256(data).hexdigest()


def metadata(file, uid):
    raw = (evidence / file).read_bytes()
    document = json.loads(raw)
    entry = next(x for x in document["results"]
                 if x["url"] == f"https://api.sketchfab.com/v3/models/{uid}")
    return json.loads(entry["text"]), digest(raw)


def candidate(file, uid, slug):
    model, source_hash = metadata(file, uid)
    assert model["license"]["url"].replace("http:", "https:") == \
        "https://creativecommons.org/licenses/by/4.0/"
    image = max(model["thumbnails"]["images"], key=lambda x: x["width"])
    path = OUT / f"{slug}.jpg"
    request = urllib.request.Request(image["url"], headers={"User-Agent": "AssetResearch/1.0"})
    with urllib.request.urlopen(request, timeout=25) as response:
        data = response.read(5_000_001)
        assert response.headers.get_content_type() == "image/jpeg"
    assert 0 < len(data) <= 5_000_000 and data[:3] == b"\xff\xd8\xff"
    path.write_bytes(data)
    return {
        "id": slug, "uid": uid, "name": model["name"],
        "author": model["user"]["displayName"],
        "page": model["viewerUrl"], "authorPage": model["user"]["profileUrl"],
        "metadata": model["uri"], "metadataEvidence": file,
        "metadataEvidenceSHA256": source_hash,
        "license": "CC-BY-4.0",
        "licenseURL": "https://creativecommons.org/licenses/by/4.0/",
        "cost": 0, "currency": "USD",
        "redistribution": "Copy, share and adapt commercially with author credit, source/license links and change notice. No endorsement. Preview unmodified; displayed scaled with contain.",
        "preview": {"local": f"/assettrial-acquire30/{slug}.jpg",
                    "source": image["url"], "sha256": digest(data),
                    "bytes": len(data), "width": image["width"], "height": image["height"],
                    "kind": "Official author model thumbnail, not local game pixels"},
        "triangles": model["faceCount"], "vertices": model["vertexCount"],
        "textureCount": model.get("textureCount"), "materialCount": model.get("materialCount"),
        "publishedAnimationCount": model["animationCount"],
        "rig": "Skeleton and skins unverified; zero published animation timelines is not proof of zero bones.",
        "format": "Archive not obtained. glTF/GLB, texture files, PBR wiring and complete-scene contents unverified.",
        "downloadPage": model["viewerUrl"],
        "downloadAPI": model["uri"] + "/download",
        "access": "Anonymous official download request returned Tinyfish target_http_error; no HTTP code exposed. No login or gate bypass attempted.",
        "status": "REJECTED for integration: no locally usable textured scene archive",
        "localMesh": None,
    }


board = {
    "decision": "REJECT integration. Fallback preview board only; no CG acceptance.",
    "base": "20e8ac9963fd772f736d9ccdee2f83838dceb3f4",
    "research": "Tinyfish search query / fetch content get only. No Tinyfish agent/browser commands.",
    "candidates": [
        candidate("final-candidates.json", "9153c2b370934758bf14c395abe36b27", "forest-rhfqcntrkf"),
        candidate("second-forest.json", "b1aec792d03a4d11a91cc4c0d7c8fb7e", "forest-ruben"),
    ],
    "spriteFright": {
        "name": "Sprite Fright / Mushroom Grove",
        "page": "https://studio.blender.org/projects/sprite-fright/mushroom_grove/",
        "project": "https://studio.blender.org/projects/sprite-fright/",
        "licensePage": "https://studio.blender.org/remixing/",
        "license": "Studio says content generally CC-BY, but requires each asset's specific license snippet. Exact downloadable set license not verified.",
        "format": "Blender production-set lead; no public glTF/GLB archive or texture inventory verified.",
        "rig": "Not inspected", "cost": None,
        "access": "Public project and set listings readable; join/login links present. Specific anonymous archive not found. No agreement, account or paid access entered.",
        "status": "REJECTED within three-minute lead budget: not immediately usable; no assertion that the film license proves set rights.",
        "preview": None,
    },
    "dragon": {
        "name": "Animated Dragon Three Motion Loops",
        "page": "https://sketchfab.com/3d-models/animated-dragon-three-motion-loops-eca98cf6cd084c1596cecf716e110c29",
        "author": "LasquetiSpice", "license": "CC-BY-4.0",
        "licenseURL": "https://creativecommons.org/licenses/by/4.0/",
        "metadataEvidence": "dragon-refresh.json", "cost": 0,
        "triangles": 19544, "textures": 5, "materials": 1,
        "publishedAnimationCount": 1, "authorMotionLoopClaim": 3,
        "format": "Unknown archive format", "rig": "Bones, clip boundaries and sockets unverified",
        "status": "Still blocked: official anonymous download returned target_http_error. Archived strongest lead retained, original dragon unchanged.",
    },
    "protectedNegatives": [
        "Current exact12phase fold 0/0 is distinct from historical392/373 expectedFAIL.",
        "Original strictoutside7/max1, membrane and dense244 occlusion negatives remain OPEN.",
        "No gameplay, collision, camera, lighting, shader or dragon changes. No new solids.",
        "Nature Kit is rejected as a CG route; no further local polish proposed.",
        "No GPU or FPS claims from headless evidence.",
    ],
}
(OUT / "PROVENANCE.json").write_text(json.dumps(board, indent=2) + "\n")
(evidence / "acquisition-artifact.json").write_text(json.dumps(board, indent=2) + "\n")
print(json.dumps({"artifact": str(OUT / "PROVENANCE.json"),
                  "previews": [c["preview"] for c in board["candidates"]]}, indent=2))
