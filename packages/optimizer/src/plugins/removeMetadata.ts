import type { Plugin } from "../types/plugins.js";
import { detachNodeFromParent } from "../xast.js";

export const name = "removeMetadata";
export const description = "removes <metadata>";

/**
 * Remove <metadata>.
 *
 * https://www.w3.org/TR/SVG11/metadata.html
 */
export const fn: Plugin = () => {
	return {
		element: {
			enter: (node, parentNode) => {
				if (node.name === "metadata") {
					detachNodeFromParent(node, parentNode);
				}
			},
		},
	};
};
