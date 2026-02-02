import type { XastNode, XastParent } from "../types/xast.js";
import { visit } from "./visit.js";

/**
 * Maps all nodes to their parent node recursively.
 */
export function mapNodesToParents(node: XastParent): Map<XastNode, XastParent> {
	const parents = new Map<XastNode, XastParent>();

	for (const child of node.children) {
		parents.set(child, node);
		visit(
			child,
			{
				element: {
					enter: (child, parent) => {
						parents.set(child, parent);
					},
				},
			},
			node,
		);
	}

	return parents;
}
