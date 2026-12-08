/**
 * Wraps every Markdown table in a scrollable container so wide tables do not break small screens.
 * Each wrapper is a named region; the tables of a page are numbered so the names differ.
 */
function walk(node, counter) {
  if (!Array.isArray(node.children)) return;
  node.children = node.children.map((child) => {
    if (child.type === 'element' && child.tagName === 'table') {
      counter.n += 1;
      return {
        type: 'element',
        tagName: 'div',
        properties: { className: ['table-wrap'], tabIndex: 0, role: 'region', ariaLabel: `Table ${counter.n}` },
        children: [child],
      };
    }
    walk(child, counter);
    return child;
  });
}

export default function rehypeTables() {
  return (tree) => walk(tree, { n: 0 });
}
