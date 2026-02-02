import type { Plugin } from "../types/plugins.js";
import { detachNodeFromParent } from "../xast.js";

export interface RemoveDescParams {
	removeAny?: boolean;
}

export const name = "removeDesc";
export const description = "removes <desc>";

const standardDescs = /^(Created with|Created using)/;

/**
 * Removes <desc>.
 * Removes only standard editors content or empty elements because it can be
 * used for accessibility. Enable parameter 'removeAny' to remove any
 * description.
 *
 * @see https://developer.mozilla.org/en-US/docs/Web/SVG/Element/desc
 */
export const fn: Plugin<RemoveDescParams> = (_root, params) => {
	const { removeAny = false } = params;
	return {
		element: {
			enter(node, parentNode) {
				if (node.name === "desc") {
					if (
						removeAny ||
						node.children.length === 0 ||
						(node.children[0].type === "text" &&
							standardDescs.test(node.children[0].value))
					) {
						detachNodeFromParent(node, parentNode);
					}
				}
			},
		},
	};
};
