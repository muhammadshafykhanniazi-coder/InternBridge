// Chart colours for the dark portal background (ink-900 #0f1442).
// Categorical slots in a FIXED order, checked with the dataviz palette validator
// (lightness band, chroma, colour-blind separation, 3:1 contrast on #0f1442): all pass.
export const SERIES = ['#338ced', '#e76624', '#00a888', '#d28e05'];

// Axis, grid and tooltip styling: quiet, so the data stands out.
export const AXIS = { stroke: '#2a3274', tick: { fill: '#a3abdb', fontSize: 12 } };
export const GRID = { stroke: '#2a3274', strokeDasharray: '3 3', vertical: false };
export const TOOLTIP = {
  contentStyle: { background: '#090d2b', border: '1px solid #2a3274', borderRadius: 12, color: '#e2e8f0', fontSize: 12 },
  labelStyle: { color: '#ffffff', fontWeight: 600 },
  itemStyle: { color: '#e2e8f0' },
  cursor: { fill: 'rgb(139 147 255 / 0.08)' },
};
