/**
 * Adds up a list of numbers.
 *
 * @param values - The numbers to add
 * @returns Their sum
 */
export const sumValues = (values: number[]) => { return values.reduce((sum, value) => { return sum + value }, 0) }
