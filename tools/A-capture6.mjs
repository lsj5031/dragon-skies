import puppeteer from 'puppeteer-core';
import assert from 'node:assert/strict';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const out = resolve(process.argv[2]);
mkdirSync(out, { recursive: true });
const hash = data => createHash('sha256').update(data).digest('hex');
const files = execFileSync('git', ['-C', root, 'ls-files', 'src'], { encoding: 'utf8' }).trim().split('\n');
const sources = Object.fromEntries(files.map(file => [file, hash(readFileSync(resolve(root, file)))]));
const errors = [], consoleMessages = [], shots = [], resourceChecks = [];
let foamPixelDifference = false;
const browser = await puppeteer.launch({
  executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  headless: true, args: ['--enable-gpu', '--use-angle=metal', '--window-size=1600,900'],
  protocolTimeout: 180000,
});
try {
  const page = await browser.newPage();
  page.on('pageerror', error => errors.push(error.stack || error.message));
  page.on('console', message => {
    if (['warn', 'warning', 'error'].includes(message.type())) {
      consoleMessages.push({ type: message.type(), text: message.text() });
    }
  });
  await page.setViewport({ width: 1600, height: 900, deviceScaleFactor: 1 });
  await page.goto('http://127.0.0.1:5181/?q=high', { waitUntil: 'networkidle0' });
  await page.waitForFunction('window.__ready === true');
  await page.evaluate(async () => {
    await window.__renderingReadyPromise;
    window.__pause(true);
    const hud = document.getElementById('hud');
    if (hud) hud.style.display = 'none';
  });
  for (const name of ['hero', 'rock-seastack-close', 'coast-shoreline-close']) {
    const meta = await page.evaluate(name => {
      const { camera, renderer, scene } = window.__three;
      if (name === 'hero') window.__setTime(4.5);
      else {
        window.__dragon.instance.group.visible = false;
        if (name === 'rock-seastack-close') {
          const rock = scene.getObjectByName('rocks').children[0].children[0];
          const r = rock.geometry.userData.baseRadius || 48;
          const h = (rock.geometry.boundingSphere?.radius || 60) * 1.4;
          camera.position.set(rock.position.x + r * 2.8, h * 0.48 + 9, rock.position.z + r * 2.6);
          camera.lookAt(rock.position.x, h * 0.32, rock.position.z);
        } else {
          camera.position.set(-595, 48, 395);
          camera.lookAt(-390, 4, 210);
        }
        camera.updateMatrixWorld(true);
        renderer.render(scene, camera);
        window.__dragon.instance.group.visible = true;
      }
      const programs = renderer.info.programs;
      return {
        time: 4.5, camera: camera.position.toArray(), environment: !!scene.environment,
        assets: window.__cc0EnvStatus, memory: { ...renderer.info.memory },
        shaderFailures: programs.filter(p => p.diagnostics?.runnable === false).map(p => p.diagnostics),
        contactRibbons: scene.getObjectByName('surf').children.length,
      };
    }, name);
    const path = resolve(out, `${name}.png`);
    await page.screenshot({ path });
    shots.push({ name, path, sha256: hash(readFileSync(path)), meta });
    console.log(JSON.stringify(shots.at(-1)));
    assert.deepEqual(meta.shaderFailures, [], 'all rendered programs must compile');
  }
  const checks = resolve(out, '../checks');
  mkdirSync(checks, { recursive: true });
  const rockView = await page.evaluate(() => {
    const { camera, renderer, scene } = window.__three;
    const rock = scene.getObjectByName('rocks').children[0].children[0];
    const r = rock.geometry.userData.baseRadius;
    const h = rock.geometry.boundingSphere.radius * 1.4;
    window.__dragon.instance.group.visible = false;
    camera.position.set(rock.position.x + r * 2.8, h * 0.48 + 9, rock.position.z + r * 2.6);
    camera.lookAt(rock.position.x, h * 0.32, rock.position.z);
    renderer.render(scene, camera);
    return camera.position.toArray();
  });
  const withFoam = await page.screenshot();
  await page.evaluate(() => {
    const { renderer, scene, camera } = window.__three;
    scene.getObjectByName('surf').visible = false;
    renderer.render(scene, camera);
  });
  const withoutFoam = await page.screenshot({ path: resolve(checks, 'rock-without-foam.png') });
  foamPixelDifference = hash(withFoam) !== hash(withoutFoam);
  assert(foamPixelDifference, 'contact foam must contribute visible pixels, not just empty geometry');
  await page.evaluate(() => { window.__three.scene.getObjectByName('surf').visible = true; });
  for (const time of [4.5, 5, 5.5, 6]) {
    const row = await page.evaluate(({ time, rockView }) => {
      window.__setTime(time);
      const { renderer, scene, camera } = window.__three;
      const rock = scene.getObjectByName('rocks').children[0].children[0];
      const h = rock.geometry.boundingSphere.radius * 1.4;
      camera.position.fromArray(rockView);
      camera.lookAt(rock.position.x, h * 0.32, rock.position.z);
      renderer.render(scene, camera);
      const geometries = new Set();
      scene.traverse(o => {
        if (o.geometry?._listeners?.dispose?.some(fn => fn.name === 'onGeometryDispose')) {
          geometries.add(o.geometry.id);
        }
      });
      return { time, memory: { ...renderer.info.memory }, programs: renderer.info.programs.length,
        sceneOwnedUploads: geometries.size };
    }, { time, rockView });
    assert.equal(row.sceneOwnedUploads, row.memory.geometries, 'GPU geometries must have scene owners');
    resourceChecks.push(row);
  }
  for (const row of resourceChecks.slice(1)) {
    assert.deepEqual(row.memory, resourceChecks[0].memory, 'settled counts must remain stable');
    assert.equal(row.programs, resourceChecks[0].programs, 'program counts must remain stable');
  }
  assert.deepEqual(errors, [], 'no page errors');
  assert.deepEqual(consoleMessages, [], 'no console warnings/errors, including WebGL diagnostics');
} finally {
  await browser.close();
  writeFileSync(resolve(out, 'manifest.json'), JSON.stringify({
    baseCommit: execFileSync('git', ['-C', root, 'rev-parse', 'HEAD'], { encoding: 'utf8' }).trim(),
    sources, shots, errors, consoleMessages, foamPixelDifference, resourceChecks,
  }, null, 2));
}
