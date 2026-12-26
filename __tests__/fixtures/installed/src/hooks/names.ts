import path from 'node:path';

import { button } from '@/components/button/button.ts';
import { missing } from '@/hooks/missing.ts';

export const joined = path.join(button, String(missing));
