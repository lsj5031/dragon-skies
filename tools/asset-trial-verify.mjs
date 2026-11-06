import { readFileSync, readdirSync, writeFileSync, statSync } from 'node:fs';
import { resolve, relative } from 'node:path';
import { createHash } from 'node:crypto';
import assert from 'node:assert/strict';
const root = resolve(import.meta.dirname, '..');
const out = '/Users/liu/Code/.task-runs/wingsoffire-cg-20261031/B/asset-dragon1';
const trial = `${out}/verified-trial-final`;
const json = path => JSON.parse(readFileSync(path, 'utf8'));
const hash = path => ({ path, bytes: statSync(path).size, sha256: createHash('sha256').update(readFileSync(path)).digest('hex') });
function files(dir) {
  return readdirSync(dir, { withFileTypes: true }).flatMap(e => e.isDirectory() ? files(`${dir}/${e.name}`) : [`${dir}/${e.name}`]);
}
const metadata = json(`${trial}/frame-metadata.json`);
const inventory = json(`${trial}/trial-inventory.json`);
const game = json(`${trial}/matched-game.json`);
assert.deepEqual(metadata.errors, []);
assert.deepEqual(game.errors, []);
assert.deepEqual(metadata.externalRequests, []);
assert.deepEqual(game.baseline.camera, game.trial.camera);
assert.deepEqual(game.baseline.lights, game.trial.lights);
assert.equal(metadata.frames.length, 47);
const animationChecks = [];
for (const name of ['cethiel', 'mattbas']) {
  assert.equal(inventory[name].clips.length, 4);
  assert.ok(inventory[name].bones.length > 0);
  assert.ok(inventory[name].meshes.some(m => m.skinned));
  for (let clip = 0; clip < 4; clip++) {
    const frames = metadata.frames.filter(f => f.name === name && f.view.startsWith(`clip${clip}-`));
    assert.equal(frames.length, 4);
    const first = frames[0].bonePose;
    let maxPositionDelta = 0, maxQuaternionDelta = 0;
    for (const frame of frames.slice(1)) frame.bonePose.forEach((bone, i) => {
      maxPositionDelta = Math.max(maxPositionDelta, Math.hypot(...bone.position.map((x, j) => x - first[i].position[j])));
      maxQuaternionDelta = Math.max(maxQuaternionDelta, Math.hypot(...bone.quaternion.map((x, j) => x - first[i].quaternion[j])));
    });
    assert.ok(maxPositionDelta > 1e-6 || maxQuaternionDelta > 1e-6, `${name} clip ${clip} actually moves bones`);
    animationChecks.push({ name, clip: inventory[name].clips[clip].name, maxPositionDelta, maxQuaternionDelta, orderedFrames: frames.map(f => relative(out, f.file)) });
  }
}
const assetFiles = files(`${root}/public/asset-trial`).map(hash);
const screenshots = files(trial).filter(f => f.endsWith('.png')).map(hash);
const sourceFiles = [...files(`${root}/src`), `${root}/index.html`, `${root}/package.json`, `${root}/package-lock.json`, ...files(`${root}/tools`).filter(f => /asset-trial/.test(f))].map(hash);
const glb = readFileSync(`${root}/public/asset-trial/cethiel/dragon-converted.glb`);
assert.equal(glb.toString('ascii', 0, 4), 'glTF');
assert.equal(glb.readUInt32LE(4), 2);
const board = json(`${out}/candidate-board.json`);
const result = {
  status: 'validated-local-trials-no-visual-upgrade-claim',
  baselineCommit: '5638bb63932f5d8c5e6cd4902d6a3777d1843d18',
  collector: 'fa2b4824-f17d-415d-8923-30102f3f4683',
  root, evidenceDirectory: out, candidateBoard: `${out}/candidate-board.json`,
  assetPagesAndLicenses: board.candidates.map(c => ({ id: c.id, author: c.author, authorPage: c.authorPage, assetPage: c.assetPage, licensePage: c.licensePage, redistributionTerms: c.redistributionTerms, free: c.free, cost: c.cost, format: c.format, textures: c.textures, rig: c.rig, animations: c.animations, localAsset: c.localAsset, preview: c.preview, compatibilityGap: c.compatibilityGap })),
  assetFiles, screenshots, sourceFiles, animationChecks,
  capture: { command: 'node tools/asset-trial-capture.mjs', headless: true, chrome: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', port: 5196, ownership: json(`${trial}/port-ownership.json`), closure: json(`${trial}/port-closed.json`), canonicalCameraAndLightsExactlyEqual: true, studioMetadata: `${trial}/frame-metadata.json`, gameMetadata: `${trial}/matched-game.json`, errors: metadata.errors, warnings: metadata.warnings, externalRequests: metadata.externalRequests, imageCount: screenshots.length },
  actualInspection: [
    'Author images: Haupt dark detailed body/broad wings; Cethiel warm plates and brown/black variants; MattBas blue simple winged body; Lasqueti scaly long-neck winged dragon with yellow eye and warm membranes.',
    'Cethiel hero/side/front/rear/top: yellow eyes, coherent painted body, small folded wings and angular silhouette. Not a close-up CG upgrade.',
    'Ordered contact sheets inspected: Cethiel walk alternates limbs; attack bends neck/lunges; death rolls body; idle is subtle. MattBas flight visibly beats full wings; run/walk limbs move; idle subtle.',
    'Matched contact inspected: baseline broad translucent wings retained; Cethiel substitutes a standing silhouette; MattBas flight surface is flat toon blue.',
    'Canonical baseline and Cethiel actual game images inspected. Same camera/light verified, but Cethiel head is cropped. That is a framing/adapter gap, not a passing comparison.',
  ],
  preservedFailures: ['capture.log: initial trial-page favicon HTTP 404', 'verified-capture.log: direct browser import of raw node_modules loader failed to resolve bare three import; fixed with new Vite-transformed loader bridge. Original files and frames preserved.'],
  exactDownloadAccess: { checkedWith: 'TinyFish fetch then FetchUrl official GET', lasqueti: 'HTTP 401', hauptBaked: 'HTTP 401', noAuthenticationAttempted: true },
  limits: ['No qualified high-quality asset downloaded: two detailed leads require authenticated access.', 'No game replacement, playable rig/control/landing/collision adapters or performance claim.', '47 studio/animation frames plus 2 canonical game images and 3 actual-frame contact sheets. Canonical game view crops model; normalized studio views provide uncropped comparison.', 'No game build or gameplay suite rerun because original source is unchanged; focused new capture and behavioral evidence checks ran.'],
};
writeFileSync(`${out}/evidence-manifest.json`, JSON.stringify(result, null, 2) + '\n');
writeFileSync(`${out}/verification.json`, JSON.stringify({ passed: true, glbVersion: 2, matchedCamera: true, matchedLights: true, clipsWithVerifiedBoneMotion: animationChecks.length, frames: metadata.frames.length, screenshots: screenshots.length, externalRequests: metadata.externalRequests, errors: [] }, null, 2) + '\n');
console.log(JSON.stringify({ passed: true, assets: assetFiles.length, screenshots: screenshots.length, movingClips: animationChecks.length, glbHash: hash(`${root}/public/asset-trial/cethiel/dragon-converted.glb`) }));
