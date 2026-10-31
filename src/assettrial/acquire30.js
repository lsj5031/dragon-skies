// Separate developer entry. The game never imports this module or its images.
if (!import.meta.env.DEV) throw new Error('Acquisition board is development-only');

const response = await fetch('/assettrial-acquire30/PROVENANCE.json');
if (!response.ok) throw new Error(`Provenance HTTP ${response.status}`);
const board = await response.json();

function element(tag, text, parent) {
  const node = document.createElement(tag);
  if (text !== undefined) node.textContent = text;
  parent?.append(node);
  return node;
}

function link(parent, label, url) {
  const parsed = new URL(url);
  if (parsed.protocol !== 'https:') throw new Error('Expected public HTTPS source');
  const a = element('a', label, parent);
  a.href = parsed.href;
  a.target = '_blank';
  a.rel = 'noopener noreferrer';
  return a;
}

for (const candidate of board.candidates) {
  const card = element('article', undefined, document.querySelector('#candidates'));
  card.dataset.candidate = candidate.id;
  element('h2', candidate.name, card);
  element('p', `By ${candidate.author} · $0 · ${candidate.license}`, card).className = 'muted';
  const figure = element('figure', undefined, card);
  const img = element('img', undefined, figure);
  img.src = candidate.preview.local;
  img.alt = `${candidate.name} by ${candidate.author}, official forest scene preview`;
  img.width = candidate.preview.width;
  img.height = candidate.preview.height;
  element('figcaption', 'Official author preview · downloaded locally · unchanged image · not game pixels', figure);
  const facts = element('dl', undefined, card);
  for (const [key, value] of [
    ['License', candidate.license],
    ['Format', 'No archive. glTF/GLB and texture files unverified.'],
    ['Inventory', `${candidate.triangles.toLocaleString('en-US')} published triangles; ${candidate.textureCount ?? 'unspecified'} textures; ${candidate.publishedAnimationCount} timelines. Rig unverified.`],
    ['Access', 'Official anonymous archive request failed. No login attempted.'],
  ]) {
    element('dt', key, facts);
    element('dd', value, facts);
  }
  const nav = element('nav', undefined, card);
  link(nav, 'Official download page', candidate.downloadPage);
  link(nav, 'CC-BY-4.0 terms', candidate.licenseURL);
  const details = element('details', undefined, card);
  element('summary', 'Exact source, SHA-256, rig and access evidence', details);
  element('pre', JSON.stringify(candidate, null, 2), details);
  link(details, 'Official archive API (access failed)', candidate.downloadAPI);
}

const sprite = document.querySelector('#sprite');
element('p', board.spriteFright.format, sprite);
element('p', board.spriteFright.license, sprite).className = 'muted';
link(sprite, 'Exact Mushroom Grove set page', board.spriteFright.page);
const dragon = document.querySelector('#dragon');
element('p', `${board.dragon.name} by ${board.dragon.author} · CC-BY-4.0 · $0`, dragon);
element('p', 'Author claims three loops; official metadata reports one timeline. Archive, bones, clip boundaries and sockets remain unverified.', dragon).className = 'muted';
link(dragon, 'Strongest archived dragon, official page', board.dragon.page);
document.querySelector('#gates').textContent = board.protectedNegatives.join('\n');
window.__acquisitionBoard = { ready: true, meshDownloads: 0, previewCount: board.candidates.length };
