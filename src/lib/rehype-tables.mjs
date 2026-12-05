/** Wraps every Markdown table in a scrollable container so wide tables do not break small screens. */
function walk(node) {
  if (!Array.isArray(node.children)) return;
  node.children = node.children.map((child) => {
    if (child.type === 'element' && child.tagName === 'table') {
      return {
        type: 'element',
        tagName: 'div',
        properties: { className: ['table-wrap'], tabIndex: 0, role: 'region', ariaLabel: 'Table' },
        children: [child],
      };
    }
    walk(child);
    return child;
  });
}

export default function rehypeTables() {
  return (tree) => walk(tree);
}
