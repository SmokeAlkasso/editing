// Every number here was read off the four references (see STYLE.md for frame numbers).
// ramp arrays = cumulative scale at frames relative to the cut; tint = RGB at luminance .08/.27/.55/.85 measured per tonal band.
// squeeze = horizontal compression: refs 1, 2 and 4 squash the full 16:9 picture into their format (x0.56 and x0.75), hence the narrow faces.
export const PRESETS = {
  noir: { // ref 1
    size: [1080, 1080], squeeze: .62, lens: { sh: .58, hi: .24 },
    grade: { tone: .72, sat: .5, black: .0, white: .985, tint: [[7, 7, 9], [62, 68, 78], [141, 144, 151], [219, 215, 214]] },
    introGrade: { tone: .8, sat: .45, tint: [[7, 6, 6], [67, 64, 64], [142, 137, 134], [231, 226, 218]] },
    glow: .34, soft: .35, sharp: 0, grain: .012, vignette: .0, flicker: 'none',
    out: [[-5, 1], [-4, 1.05], [-3, 1.26], [-2, 1.46], [-1, 1.75], [0, 1.96]], into: [[0, 1.9], [1, 1.55], [2, 1.24], [3, 1.07], [4, 1.035], [6, 1.01], [9, 1]],
    mix: ['zoomInvert', 'zoomInvert', 'pip', 'zoomInvert', 'slideInvert', 'zoomInvert', 'zoomInvert', 'zoomInvert', 'zoomInvert', 'zoomInvert', 'zoomInvert', 'slideInvert', 'zoomInvert'],
    introCut: 'soft', beatPattern: [1], push: .012, tail: 14,
    caption: { font: 'Roboto', style: 'italic', weight: 400, size: .0505, upper: true, x: .5, y: .5, sx: 1, mode: 'stretch1', shadow: [-.0035, .0035, .85], blink: .17, warp: .14 },
    title: { font: 'Roboto', style: 'italic', weight: 400, cap: .19, y: .49, upper: true, blend: 'difference', pop: 'stretch', blink: .1 },
    sign: { where: 'topleft', font: 'Roboto', style: 'italic', weight: 500, size: .075, blend: 'difference', len: 9, blink: .3 }
  },
  grain: { // ref 2
    size: [1080, 1080], squeeze: .62, lens: { sh: .5, hi: .3 },
    grade: { tone: .45, sat: 1.25, black: .018, white: 1, tint: [[11, 10, 12], [78, 58, 82], [184, 126, 172], [240, 215, 238]] },
    introGrade: { tone: .55, sat: 1.05, tint: [[17, 13, 12], [78, 62, 52], [159, 132, 112], [234, 215, 193]] },
    invTint: 1, glow: .12, soft: 0, sharp: .9, grain: .085, vignette: .0, flicker: 'film',
    out: [[-4, 1], [-3, 1.02], [-2, 1.08], [-1, 1.2], [0, 1.4]], into: [[0, 1.42], [1, 1.25], [2, 1.12], [3, 1.03], [4, 1.01], [6, 1]],
    mix: ['strobe', 'strobe', 'strobe', 'strobe', 'strobe', 'strobe', 'hard', 'strobe', 'strobe', 'hard', 'hard', 'hard'],
    introCut: 'hard', beatPattern: [2, 1, 2, 1, 2, 2, 1, 2, 1, 2, 1, 1, 1], push: .02, tail: 40, xfadeLast: 9,
    caption: { font: 'Arimo', style: 'italic', weight: 500, size: .047, upper: false, lower: true, x: .5, y: .925, yTall: .765, sx: .62, mode: 'slice', box: .92, blink: 0 },
    title: { font: 'Gelasio', style: 'normal', weight: 600, cap: .53, y: .52, upper: true, blend: 'difference', pop: 'cut', blink: 0, fade: 8, maxW: .93, ls: -.03, stretch: .165 },
    sign: { where: 'topleft', font: 'Gelasio', style: 'normal', weight: 600, cap: .21, stretch: .16, blend: 'difference', len: 33, blink: .15, intro: true }
  },
  ember: { // ref 3
    size: [1440, 1080], squeeze: .82, lens: { sh: .64, hi: .12 },
    tintCold: [[19, 17, 20], [73, 63, 79], [140, 138, 156], [211, 213, 223]],
    grade: { tone: .84, sat: 1.25, black: .04, white: .97, tint: [[24, 15, 15], [114, 45, 28], [186, 125, 92], [220, 213, 201]] },
    introGrade: { tone: .86, sat: 1.2, tint: [[23, 15, 15], [113, 46, 30], [174, 125, 107], [226, 214, 204]] },
    glow: .42, soft: .4, sharp: 0, grain: .008, vignette: .2, flicker: 'tri', flickerIntro: true,
    out: [[-4, 1], [-3, 1.05], [-2, 1.22], [-1, 1.51], [0, 2.1]], into: [[-1, 1.75], [0, 1.45], [1, 1.2], [2, 1.05], [3, 1.015], [6, 1]], rot: .16, warp: .05,
    mix: ['whip', 'whip', 'whip', 'whip', 'whip', 'invertHit', 'hard', 'invertHit', 'whip', 'whip', 'whip', 'whip', 'double', 'invertHit', 'invertHit', 'hard', 'invertHit', 'hard', 'invertHit', 'hard', 'invertHit'],
    introCut: 'hard', beatPattern: [1, 1, 1, 1, 1, 1, .5, .5, 1, 1, 1, 1, 1, 1, 1, .5, .5, 1, 1, 1, 1], push: .006, tail: 3, hook: 3, dropCut: 'pipGrey',
    caption: { font: 'Arimo', style: 'italic', weight: 400, size: .048, upper: true, x: .5, y: .5, sx: 1, mode: 'stretchFull', shadow: [.002, .002, .9], blink: .05 },
    title: { font: 'Playfair Display', style: 'normal', weight: 400, cap: .95, y: .5, upper: true, blend: 'difference', pop: 'cut', blink: .12, maxW: .95, fill: .95, numFont: 'Carlito', numCap: .38 },
    sign: { where: 'topright', font: 'Arimo', style: 'normal', weight: 400, cap: .075, narrow: .0165, blend: 'normal', alpha: .75, len: 27, blink: 0, intro: true }
  },
  flash: { // ref 4
    size: [1440, 1080], squeeze: .75, lens: { sh: .5, hi: .3 },
    grade: { tone: .7, sat: .6, black: .0, white: .98, tint: [[8, 6, 9], [69, 63, 75], [153, 140, 143], [221, 216, 214]] },
    introGrade: { tone: .8, sat: .6, tint: [[7, 3, 3], [91, 60, 50], [171, 137, 123], [225, 209, 201]] },
    glow: .4, soft: .35, sharp: 0, grain: .006, vignette: .147, flicker: 'dark', darkAt: [0, 4, 7, 15, 19, 23], invTint: 2,
    out: [[-4, 1], [-3, 1.04], [-2, 1.17], [-1, 1.44], [0, 2.02], [1, 2.9]], into: [[0, 2.1], [1, 1.68], [2, 1.41], [3, 1.24], [4, 1.14], [5, 1.05], [7, 1]],
    mix: ['through', 'through', 'invDouble', 'bands', 'flash', 'flash', 'invertHit', 'pip', 'flash', 'through', 'invDouble', 'bands', 'flash', 'flash', 'pip', 'pip', 'through', 'through', 'invDouble', 'doors', 'flash', 'through', 'invDouble', 'flash'],
    introCut: 'soft', beatPattern: [1, 1, 1, 1, 1, 1, 1, 2, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1], push: .006, tail: 26, dropCut: 'doors', endFlash: true,
    caption: { font: 'Montserrat', style: 'italic', weight: 500, size: .0665, upper: false, lower: true, x: .5, y: .497, sx: 1, mode: 'blink', shadow: [-.0014, .0028, .8], blink: 0, jitter: .0012 },
    title: { font: 'Gelasio', style: 'normal', weight: 400, cap: .662, y: .5, upper: true, blend: 'difference', pop: 'liquid', blink: 0, maxW: .94, ls: -.02, stretch: .25 },
    sign: { where: 'outro', font: 'Tinos', style: 'normal', weight: 700, size: .125, blend: 'normal', len: 26 }
  }
};
