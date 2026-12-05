// The colour dots in the header. The choice is saved in the browser.
export const ACCENTS = [
  { id: 'periwinkle', label: 'Periwinkle', swatch: '#8b93ff' },
  { id: 'teal', label: 'Teal', swatch: '#2dd4bf' },
  { id: 'sky', label: 'Sky', swatch: '#60a5fa' },
  { id: 'rose', label: 'Rose', swatch: '#fb7185' },
  { id: 'green', label: 'Green', swatch: '#4ade80' },
  { id: 'gold', label: 'Gold', swatch: '#e2b44c' },
];

const KEY = 'cui.accent';

export function applyAccent(id) {
  const root = document.documentElement;
  if (!id || id === 'periwinkle') delete root.dataset.accent;
  else root.dataset.accent = id;
  localStorage.setItem(KEY, id || 'periwinkle');
}

export const savedAccent = () => localStorage.getItem(KEY) || 'periwinkle';
