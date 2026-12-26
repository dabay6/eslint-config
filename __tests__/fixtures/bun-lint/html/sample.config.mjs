import { withBase, withHtml } from '@dabay6/eslint-config';

export default [...withBase(), ...withHtml({ pageFiles: ['src/page.html'] })];
