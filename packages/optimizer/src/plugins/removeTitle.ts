import type { Plugin } from "../types/plugins.js";
import { detachNodeFromParent } from "../xast.js";

export const name = "removeTitle";
export const description = "removes <title>";

/**
 * Remove <title>.
 *
 * https://developer.mozilla.org/en-US/docs/Web/SVG/Element/title
 */
export const fn: Plugin = () => {
	return {
		element: {
			enter(node, parentNode) {
				if (node.name === "title") {
					detachNodeFromParent(node, parentNode);
				}
			},
		},
	};
};
