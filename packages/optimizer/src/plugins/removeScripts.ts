import type { Plugin } from "../types/plugins.js";
import { detachNodeFromParent } from "../xast.js";
import { attrsGroups } from "./_collections.js";

export const name = "removeScripts";
export const description = "removes scripts";

/** Union of all event attributes. */
const eventAttrs = [
	...attrsGroups.animationEvent,
	...attrsGroups.documentEvent,
	...attrsGroups.documentElementEvent,
	...attrsGroups.globalEvent,
	...attrsGroups.graphicalEvent,
];

/**
 * Remove scripts.
 *
 * https://www.w3.org/TR/SVG11/script.html
 */
export const fn: Plugin = () => {
	return {
		element: {
			enter(node, parentNode) {
				if (node.name === "script") {
					detachNodeFromParent(node, parentNode);
					return;
				}

				for (const attr of eventAttrs) {
					if (node.attributes[attr] != null) {
						delete node.attributes[attr];
					}
				}
			},
			exit(node, parentNode) {
				if (node.name !== "a") {
					return;
				}

				for (const attr of Object.keys(node.attributes)) {
					if (attr === "href" || attr.endsWith(":href")) {
						if (
							node.attributes[attr] == null ||
							!node.attributes[attr].trimStart().startsWith("javascript:")
						) {
							continue;
						}

						const index = parentNode.children.indexOf(node);
						const usefulChildren = node.children.filter(
							(child) => child.type !== "text",
						);
						parentNode.children.splice(index, 1, ...usefulChildren);
					}
				}
			},
		},
	};
};
