// Separate development entry: never imported by the game or production build.
if (!import.meta.env.DEV) throw Error('Developer board only');
const response = await fetch('/wingasset34/PROVENANCE.json');
if (!response.ok) throw Error(`Local evidence HTTP ${response.status}`);
const board = await response.json();
const add = (tag, text, parent) => {
  const node = document.createElement(tag);
  if (text !== undefined) node.textContent = text;
  parent.append(node);
  return node;
};
const images = [];
for (const candidate of board.candidates) {
  const card = add('article', undefined, document.querySelector('#cards'));
  card.dataset.candidate = candidate.id;
  add('h2', candidate.name, card);
  add('small', candidate.author, card);
  const figure = add('figure', undefined, card), image = add('img', undefined, figure);
  image.width = 1600; image.height = 900;
  const caption = add('figcaption', undefined, figure);
  images.push({ candidate, image, caption });
  const facts = add('dl', undefined, card);
  for (const [name, value] of Object.entries(candidate.facts)) {
    add('dt', name, facts); add('dd', value, facts);
  }
  for (const [label, url] of Object.entries(candidate.links)) {
    const a = add('a', label, card);
    a.href = url; a.target = '_blank'; a.rel = 'noopener noreferrer';
    card.append(document.createTextNode(' · '));
  }
  const details = add('details', undefined, card);
  add('summary', 'Exact image / source / state / hash provenance', details);
  add('pre', JSON.stringify(candidate, null, 2), details);
}
const selector = document.querySelector('#view');
function update() {
  for (const { candidate, image, caption } of images) {
    const capture = candidate.captures.find(c => c.view === selector.value);
    image.src = capture.local;
    image.alt = `${candidate.name}, matched ${capture.view}, original 1600×900 browser capture`;
    caption.textContent = `${capture.view} · original 1600×900 · ${candidate.presentation}`;
  }
  document.querySelector('#status').textContent = `Shared ${selector.selectedOptions[0].textContent} view. No auto-framing, crop or image recoloring.`;
}
selector.addEventListener('change', update);
for (const [id, delta] of [['previous', -1], ['next', 1]]) {
  document.querySelector(`#${id}`).addEventListener('click', () => {
    selector.selectedIndex = (selector.selectedIndex + delta + selector.length) % selector.length;
    update();
  });
}
document.querySelector('#alternative').textContent = board.alternative.description;
const alternativeLink = add('a', 'MattBas, official free GLB + flight reference', document.querySelector('#alternative'));
alternativeLink.href = board.alternative.page;
document.querySelector('#research').textContent = JSON.stringify({ research: board.research, gates: board.gates }, null, 2);
update();
window.__wingasset34Board = { ready: true, candidates: board.candidates.length };
