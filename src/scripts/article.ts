// Article pages: a copy button on each code block.
const prose = document.querySelector<HTMLElement>('[data-prose]')!;
const { copy, copied, copyFailed } = prose.dataset;
for (const pre of prose.querySelectorAll('pre')) {
 const code = pre.textContent ?? '';
 const block = document.createElement('div'); block.className = 'code';
 const button = document.createElement('button'); button.type = 'button'; button.textContent = copy!; button.setAttribute('aria-live', 'polite');
 let timer: ReturnType<typeof setTimeout>;
 button.addEventListener('click', async () => {
  try { await navigator.clipboard.writeText(code); button.textContent = copied!; } catch { button.textContent = copyFailed!; }
  clearTimeout(timer); timer = setTimeout(() => { button.textContent = copy!; }, 1500);
 });
 pre.replaceWith(block); block.append(pre, button);
}
