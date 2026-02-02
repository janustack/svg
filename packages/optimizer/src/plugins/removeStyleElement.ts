import type { Plugin } from "../types/plugins.js";
import { detachNodeFromParent } from "../xast.js";

export const name = "removeStyleElement";
export const description = "removes <style> element";

/**
 * Remove <style>.
 *
 * https://www.w3.org/TR/SVG11/styling.html#StyleElement
 */
export const fn: Plugin = () => {
	return {
		element: {
			enter: (node, parentNode) => {
				if (node.name === "style") {
					detachNodeFromParent(node, parentNode);
				}
			},
		},
	};
};
