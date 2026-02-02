import type { Plugin } from "../types/plugins.js";
import type { XastElement } from "../types/xast.js";
import { detachNodeFromParent } from "../xast.js";
import { elemsGroups } from "./_collections.js";

export const name = "removeUselessDefs";
export const description = "removes elements in <defs> without id";

/**
 * Removes content of defs and properties that aren't rendered directly without ids.
 */
export const fn: Plugin = () => {
	return {
		element: {
			enter: (node, parentNode) => {
				if (
					node.name === "defs" ||
					(elemsGroups.nonRendering.has(node.name) &&
						node.attributes.id == null)
				) {
					const usefulNodes: XastElement[] = [];
					collectUsefulNodes(node, usefulNodes);
					if (usefulNodes.length === 0) {
						detachNodeFromParent(node, parentNode);
					}
					node.children = usefulNodes;
				}
			},
		},
	};
};

const collectUsefulNodes = (
	node: XastElement,
	usefulNodes: XastElement[],
): void => {
	for (const child of node.children) {
		if (child.type === "element") {
			if (child.attributes.id != null || child.name === "style") {
				usefulNodes.push(child);
			} else {
				collectUsefulNodes(child, usefulNodes);
			}
		}
	}
};
