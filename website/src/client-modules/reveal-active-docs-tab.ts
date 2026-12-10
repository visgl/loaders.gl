/**
 * Docusaurus client module. On phones the docs tab strip is one sideways-scrolling row,
 * so scroll it to show the tab of the page that was just opened.
 */
export function onRouteDidUpdate(): void {
  for (const tab of document.querySelectorAll<HTMLElement>('.docs-page-tabs__tab--active')) {
    const strip = tab.parentElement;
    if (strip && strip.scrollWidth > strip.clientWidth) {
      const tabLeft =
        tab.getBoundingClientRect().left - strip.getBoundingClientRect().left + strip.scrollLeft;
      strip.scrollLeft = tabLeft - (strip.clientWidth - tab.offsetWidth) / 2;
    }
  }
}
