// Which section of an article is being read. Pure numbers, so tests/toc.test.mjs can walk through a page.

/** A heading counts as read once it is this close to the top of the window. A jump to a section stops well above it. */
export const READING_LINE = 96;

/**
 * Index of the current section, or -1 before the first one.
 * @param tops headings' distance from the top of the window, in page order
 * @param y how far the page is scrolled
 * @param max how far it can be scrolled
 * @param height height of the window
 */
export function currentSection(tops: number[], y: number, max: number, height: number): number {
 if (!tops.length) return -1;
 let line = Math.min(READING_LINE, height / 2);
 // Sections near the end may be too short to ever reach the line. Then the line slides down to the bottom edge over the
 // last stretch, so each of them still gets its turn, in order, and the last one is current at the end of the page.
 const lastTop = tops.at(-1)! + y;
 if (lastTop - line > max && max > 0) {
  const start = Math.max(0, max - (height - line));
  line += Math.min(1, Math.max(0, (y - start) / (max - start))) * (height - line);
 }
 // Half a pixel of tolerance: browsers round scroll positions.
 let index = tops.length - 1;
 while (index >= 0 && tops[index]! > line + .5) index--;
 return index;
}

/**
 * Scrolling down never steps back and scrolling up never steps forward, even when the page grows meanwhile (the
 * comments load near the end). `moved` is how far the page went; 0 means something else changed, so nothing is held.
 */
export function follow(index: number, current: number, moved: number): number {
 return moved > 0 ? Math.max(index, current) : moved < 0 ? Math.min(index, current) : index;
}
