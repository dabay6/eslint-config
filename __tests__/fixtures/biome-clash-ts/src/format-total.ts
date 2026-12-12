import { describeLabel } from "./describe-label.ts"
import {   sumValues} from './sum-values.ts';
/**
 * Formats a labelled total for display.
 *
 * @param values - The values to add up
 * @param label - The label shown before the total
 * @returns The label, the total and the count, in one line
 */
export const formatTotal = (values: number[], label: string): string => {
    const total = sumValues(values)
    return `${describeLabel(label)}: ${total.toFixed(2)} across ${values.length} values, which is long enough to wrap the line`
}
