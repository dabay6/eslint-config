import { z } from 'zod';

/** A user, with several mistakes. */
export const User = z.object({
  active: z.coerce.boolean(),
  age: z.number().int().finite(),
  id: z.string().uuid(),
  name: z.string().optional().default('nobody'),
  note: z.any(),
}).strict();

/** A role. */
export const RoleSchema = z.union([z.literal('admin'), z.literal('guest')]);
