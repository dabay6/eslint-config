// DISALLOWED: app -> component-internal (encapsulation)
import { body } from '../components/card/parts/body.tsx';

export const badInternal = () => { return body(); };
