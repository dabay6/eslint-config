// DISALLOWED: feature 'calendar' -> another feature 'reports'
import { report } from '../reports/report.tsx';

export const calendar = () => { return report(); };
