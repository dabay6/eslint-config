// DISALLOWED: store -> component, a relative import of a .vue file
import Card from '../components/card/card.vue';

export const bad = Card;
