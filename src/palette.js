/**
 * Colour palette sampled from the reference painting.
 * Everything in the scene pulls its colours from here so the whole image stays
 * tonally consistent (warm pink sky -> pale mint sea -> rust orange dragon).
 */
export const PAL = {
  sky: {
    zenith: '#8d7cbb',
    upper: '#b7a1cb',
    mid: '#e0b4c7',
    low: '#f6cfc0',
    horizon: '#f9ecd2',
    sea: '#d3ece4',
    sun: '#fff7de',
    sunGlow: '#ffd9a8',
  },
  ocean: {
    deep: '#3f7d78',
    mid: '#74b1a7',
    shallow: '#cbe7dd',
    foam: '#f2faf5',
    glint: '#fff3d6',
  },
  cloud: {
    lit: '#fff6e8',
    mid: '#f4d5ca',
    shade: '#c4a3bc',
    far: '#e6d2dd',
  },
  rock: {
    base: '#9dae9c',
    lit: '#c6cfbb',
    shade: '#79887d',
    dark: '#5f6d68',
  },
  map: {
    grass: '#a4c16d',
    grassDark: '#7fa253',
    forest: '#5b8750',
    rainforest: '#43784a',
    rock: '#756a61',
    snow: '#f4f2ee',
    ice: '#bcdce9',
    sand: '#dfc78d',
    dune: '#d0b574',
    mud: '#9a7f57',
    beach: '#ecdcb4',
    river: '#8fc9c4',
  },
  build: {
    stone: '#cdb896',
    stoneDark: '#a89272',
    red: '#b2553f',
    redDark: '#8d3f30',
    sand: '#d9bd8b',
    sandDark: '#b99a6a',
    ice: '#dceef8',
    iceDeep: '#a9d2e4',
    wood: '#7d5a3c',
    gold: '#e8c465',
    jade: '#6fae8b',
    water: '#bfe4da',
  },
  /**
   * The dragon in the reference is *rust*, not sand. Sampling the painting
   * (616x338, so `p{x,y}` below) gives the chest #c8662a and #d06821, the flank
   * #b5602f, the spine's dorsal scales #704332 / #693837, and the belly
   * #ffd7ab -> #efd7b0. The earlier table sat a full step too grey and a full
   * step too yellow: an olive-tan animal on a teal sea looks like a different
   * species from the painting's warm orange one. Values are pulled back ~15%
   * from the lit pixels because the scene relights them under a pink sky.
   */
  dragon: {
    // Histogramming the painting's own back and neck-top crops (70x40 and 60x30
    // at the shoulder) gives #976655 and #976757 with #64362C in the seams — a
    // **cool taupe-brown**, not the saturated rust the earlier table used for
    // `back`. The orange is real but it lives on the flank and the throat; the
    // top third of the animal is greyish brown. Painting the whole upper body
    // rust is the single biggest reason it read as a different animal.
    // Measured side by side at matched head scale, the rendered hide comes out a
    // third darker than the painting's: the scene's key is dimmer than the
    // illustration's, and the albedos had been pulled 15% below the sampled
    // pixels to compensate. That correction was the wrong way round — the whole
    // animal read as a dark brown dragon next to a light orange one. These sit
    // *on* the samples now.
    top: '#8a6150',         // dorsal scale crowns, over the seams
    // ...and greyer than the sampled #8a5f4c: the scene's warm key pushes every
    // albedo a full hue step toward orange, and the painting's skull is a cool
    // grey-brown that was coming out the same colour as the cheek.
    // Less blue, not more value. The painting's orange is a *fire* orange
    // (#e26c04 sampled on the lit cheek) and the first brightening pass raised
    // every channel together, which turned a rust animal pink. The contrast
    // between the grey plate and the cheek is in saturation.
    headTop: '#8f6d55',     // the skull rides the same taupe as the neck's top
    // Sampling the painting's upper flank rather than its spine gives #986253,
    // #9C766C and #AB806C: a *desaturated* grey-brown (R−B of 50, against 69 on
    // the old value). Too saturated here and the top third of the animal reads
    // as more orange instead of less, which is what made the whole hide one
    // hue under a warm key.
    back: '#9d7466',        // upper flank / temple, the taupe band
    // Sampled off the painting's flank the orange is #c16c44 — a rust with a
    // real amount of blue in it, not the near-chrome #cf7136 this was. Against
    // the cool sea the saturated version read as plastic.
    flank: '#c26f42',       // the warm orange starts near the widest point
    flankHi: '#cf7a46',
    // The belly was near-white under this sky, which turned the whole underside
    // into a stripe. The painting's pale parts are sand, not paper — and
    // sampling the torso's underside gives #E69F5E, a warm peach (R−B of 136)
    // rather than the cream this was (R−B of 60), which read as a pale bib with
    // a hard edge against an otherwise orange animal.
    belly: '#e9c49a',
    // The tail's underside is the same pale sand in the painting, but a 0.2-wide
    // tube turned toward the key flares this much cream to white, and the raised
    // tail is the one surface the chase camera sees from directly astern. One
    // step down and one step warmer keeps it reading as the pale side without it
    // becoming the brightest thing on the animal.
    // ...and it has to go a good deal darker than a "slightly warmer sand":
    // #c69a70 still lit up to cream on a tube turned into the key. At #a67c55
    // the underside stays the pale side of the tail without becoming the
    // brightest surface in the frame.
    tailBelly: '#a67c55',
    // The throat and the jaw's underside are sand, one step under the cheek —
    // not the near-white slab they were, which turned every front view into a
    // pale bib hanging under the head.
    jaw: '#d6a877',         // underside of the head
    // The one genuinely hot area. Sampling the painting's lower cheek gives
    // #c75907 and #e77d26 — an R−B of 192, far hotter than the flank's 125. At
    // #d06b28 the cheek rendered at the flank's saturation, so the head lost
    // the orange that separates it from the snout above it.
    cheek: '#dd6f1c',       // the one genuinely hot area: lower cheek
    stripe: '#57301f',
    // Under this sky both of these blew out to white; the sample is #f7e8c8 in
    // the painting's own light, so the albedo has to sit below it.
    // The painting's sheet samples #f2efd9 / #fff4e5 at the outer panel and
    // #e7b481 where it runs into the leading edge. It is the palest thing on
    // the animal by a wide margin; the old #e4ca9d sat a full step down and
    // rendered as tan leather.
    // The painting's sheet runs from #fff4e5 along the leading edge to #e7b481
    // where it folds into the arm — a 25% value swing, not the 8% the old pair
    // gave. That swing is the only shading a flat sheet has at chase distance.
    // ...but an albedo at #fff8ec rendered *above* the painting's lit value
    // (the scene's pink sky lifts everything), which bleached the biggest
    // surface on the animal to paper. These sit a step under the samples so
    // they land on them once lit.
    membrane: '#fbe9d1',    // warm cream, not white
    membraneDeep: '#f0c194',
    membraneEdge: '#a3622b',
    // the wash that runs back toward the body: in the painting the membrane
    // under the arm is a hot peach (#f0b073 sampled), not the sand this was
    membraneRoot: '#ee9b4e',
    membraneVein: '#a9743f',
    bone: '#7c3d24',
    // ridge and shadow of the same rod: the painting's wing bones catch a
    // highlight along the top and go almost black underneath
    boneLit: '#a05d34',
    boneDark: '#57250f',
    // The painting's horns are darker than the skull they sit on — a mid
    // grey-brown with a near-black crease underneath, not the pale khaki this
    // was, which rendered as bone-white quills against the sky.
    horn: '#7d5841',
    // a step under the sampled #6b4a30: the blades are small, nearly matte and
    // face straight up into the key, so a sampled albedo put them *brighter*
    // than the hide they sit on — a row of pale thorns instead of the
    // painting's dark sawtooth.
    spike: '#4e3522',
    // The ridge is a silhouette element: in the painting the teeth are darker
    // than the hide behind them. A pale tip made them vanish into the back.
    spikeTip: '#5a3a24',
    // the painting's claws are dark horn, not pale plastic: both the toes and
    // the little thumb hook at the wrist read near-black against the sheet
    claw: '#3a2317',
    tooth: '#fbf3e2',
    eye: '#e0a53a',
    pupil: '#1a0c07',
    // The painting's mouth is a *pale* pink-grey, not a red cave: on the open
    // jaw the lit interior samples around #c98a86 and the shadowed floor is
    // only a shade below it.
    // ...but the *floor* is nearly black. Sampling the open mouth at (405,280)
    // gives #472030 in the shadowed part; a pale salmon cave read as a pink
    // plastic interior at every gape, and the tongue filled the whole opening.
    mouth: '#96544e',
    mouthDeep: '#4e2229',
    tongue: '#a45f58',
    nostril: '#4a3020',
  },
  coast: {
    pelagicDeep: '#1d5462',
    shelfTeal: '#34838a',
    lagoonTurquoise: '#5ec5b8',
    shoalMint: '#99e2d2',
    subsurfaceJade: '#49cab6',
    surfFoam: '#f8fcff',
    wetSand: '#b89b6e',
    wetBasalt: '#2e2b27',
    sunScatter: '#ffe6bd',
  },
};

/** hex string -> [r,g,b] in 0..1 linear-ish (sRGB values, three converts). */
export function rgb(hex) {
  const c = hex.replace('#', '');
  return [
    parseInt(c.slice(0, 2), 16) / 255,
    parseInt(c.slice(2, 4), 16) / 255,
    parseInt(c.slice(4, 6), 16) / 255,
  ];
}

export function vec3(hex) {
  const [r, g, b] = rgb(hex);
  return [r, g, b];
}

/** three colour space: work in sRGB, let three convert for lighting. */
export function toLinearVec3(hex) {
  const c = rgb(hex).map((v) => (v <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4)));
  return c;
}

export const SUN_DIR = Object.freeze({ x: -0.56, y: 0.24, z: -0.79 });


export function mixHex(a, b, t) {
  const A = rgb(a);
  const B = rgb(b);
  const out = A.map((v, i) => v + (B[i] - v) * t);
  return out;
}
