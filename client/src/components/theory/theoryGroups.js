const LEVEL_ORDER = ['A1', 'A2', 'B1', 'B2', 'C1'];

// Groups a flat topic list into { category, levelRange, topics } — the
// category's own level range is derived from its topics rather than
// stored anywhere, so it can't drift out of sync with the data.
export function groupByCategory(topics) {
  const groups = new Map();
  for (const topic of topics) {
    const key = topic.category || 'Другое';
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(topic);
  }
  return [...groups.entries()].map(([category, categoryTopics]) => {
    const levels = [...new Set(categoryTopics.map((t) => t.level))].sort(
      (a, b) => LEVEL_ORDER.indexOf(a) - LEVEL_ORDER.indexOf(b)
    );
    const levelRange = levels.length > 1 ? `${levels[0]}–${levels[levels.length - 1]}` : levels[0] || '';
    const readCount = categoryTopics.filter((t) => t.read).length;
    return { category, levelRange, topics: categoryTopics, readCount };
  });
}

export function categoryPath(language, category) {
  return `/theory/category/${language}/${encodeURIComponent(category)}`;
}
