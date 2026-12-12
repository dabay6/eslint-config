/**
 * Describes a label as a query, the way a search page would.
 *
 * @param label - The label to describe
 * @returns The query's description
 */
export const describeLabel = (label: string): string => {
  // eslint-disable-next-line id-length -- the search page's own key
  const query = { q: label.trim(), page: 1, size: 20, sort: 'name', direction: 'ascending', include: 'everything', highlight: true };
  return `${query.q} (page ${query.page} of results sorted by ${query.sort})`;
};
