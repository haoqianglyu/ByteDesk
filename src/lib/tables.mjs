// Sätteri hast plugin: wraps each table so a wide one scrolls sideways inside the column instead of being cut off.
export function tables() {
  return {
    name: 'bytedesk-tables',
    before(root, ctx) {
      for (const node of root.children) if (node.type === 'element' && node.tagName === 'table') {
        ctx.replaceNode(node, { type: 'element', tagName: 'div', properties: { className: ['table'] }, children: [node] });
      }
    },
  };
}
