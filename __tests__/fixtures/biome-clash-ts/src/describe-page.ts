/**
 * Describes a page of results as a query, suppressing the short key around the whole statement.
 *
 * @param page - The page number
 * @returns The query's description
 */
export const describePage = (page: number): string => {
  /* eslint-disable id-length -- the search page's own key */
  const query = { q: 'all', page, size: 20, sort: 'name', direction: 'ascending', include: 'everything', highlight: true };
  /* eslint-enable id-length */
  return `${query.q} (page ${query.page})`;
};
