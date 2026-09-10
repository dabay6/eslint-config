/** Minimal shape of a member signature carrying a key at rule runtime. */
export type KeyedNode = { key?: PropertyKeyNode };

/** The `key` payload: an identifier (`name`) or a string literal (`value`). */
type PropertyKeyNode = { name?: string; type?: string; value?: string };
