/** Tags a template as HTML. */
const html = String.raw;

/** A card with several mistakes. */
export const card = (name: string) => {
  return html`<div id="a"><button>${name}</button><img src='a.png'><a target="_blank" href="https://example.com">b</a><div id="a"></div></div>`;
};
