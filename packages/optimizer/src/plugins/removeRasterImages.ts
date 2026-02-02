import type { Plugin } from "../types/plugins.js";
import { detachNodeFromParent } from "../xast.js";

export const name = "removeRasterImages";
export const description = "removes raster images";

/**
 * Remove raster images references in <image>.
 *
 * @see https://bugs.webkit.org/show_bug.cgi?id=63548
 */
export const fn: Plugin = () => {
	return {
		element: {
			enter(node, parentNode) {
				if (
					node.name === "image" &&
					node.attributes["xlink:href"] != null &&
					/(\.|image\/)(jpe?g|png|gif)/.test(node.attributes["xlink:href"])
				) {
					detachNodeFromParent(node, parentNode);
				}
			},
		},
	};
};
