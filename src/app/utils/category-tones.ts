// The look of one category: a colour dot, a light wash for item cards, and a filled chip for
// the selected category. The class names are written out in full so Tailwind can find them.
export interface CategoryTone {
  dot: string;
  card: string;
  chip: string;
}

// Used for items with no category.
export const NEUTRAL_TONE: CategoryTone = {
  dot: 'bg-ink/20 dark:bg-ink-dark/30',
  card: 'bg-panel dark:bg-panel-dark',
  chip: 'bg-ink/10 text-ink dark:bg-white/10 dark:text-ink-dark',
};

// The category colours, in the order they are handed out.
const TONES: CategoryTone[] = [
  {
    dot: 'bg-rose-500',
    card: 'bg-rose-50 dark:bg-rose-500/10',
    chip: 'bg-rose-100 text-rose-900 dark:bg-rose-500/20 dark:text-rose-100',
  },
  {
    dot: 'bg-amber-500',
    card: 'bg-amber-50 dark:bg-amber-500/10',
    chip: 'bg-amber-100 text-amber-900 dark:bg-amber-500/20 dark:text-amber-100',
  },
  {
    dot: 'bg-teal-500',
    card: 'bg-teal-50 dark:bg-teal-500/10',
    chip: 'bg-teal-100 text-teal-900 dark:bg-teal-500/20 dark:text-teal-100',
  },
  {
    dot: 'bg-violet-500',
    card: 'bg-violet-50 dark:bg-violet-500/10',
    chip: 'bg-violet-100 text-violet-900 dark:bg-violet-500/20 dark:text-violet-100',
  },
  {
    dot: 'bg-sky-500',
    card: 'bg-sky-50 dark:bg-sky-500/10',
    chip: 'bg-sky-100 text-sky-900 dark:bg-sky-500/20 dark:text-sky-100',
  },
  {
    dot: 'bg-lime-500',
    card: 'bg-lime-50 dark:bg-lime-500/10',
    chip: 'bg-lime-100 text-lime-900 dark:bg-lime-500/20 dark:text-lime-100',
  },
  {
    dot: 'bg-fuchsia-500',
    card: 'bg-fuchsia-50 dark:bg-fuchsia-500/10',
    chip: 'bg-fuchsia-100 text-fuchsia-900 dark:bg-fuchsia-500/20 dark:text-fuchsia-100',
  },
  {
    dot: 'bg-orange-500',
    card: 'bg-orange-50 dark:bg-orange-500/10',
    chip: 'bg-orange-100 text-orange-900 dark:bg-orange-500/20 dark:text-orange-100',
  },
];

// Gives a category its colour, based on its position in the category list. Neighbouring
// categories always get different colours (the colours repeat only after eight categories).
// A category that is not in the list gets the neutral look.
export function getCategoryTone(category: string, allCategories: string[]): CategoryTone {
  const position = allCategories.indexOf(category);
  if (position < 0) {
    return NEUTRAL_TONE;
  }
  return TONES[position % TONES.length];
}
