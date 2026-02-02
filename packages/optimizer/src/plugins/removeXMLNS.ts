import type { Plugin } from "../types/plugins.js";

export const name = "removeXMLNS";
export const description = "removes xmlns attribute (for inline svg)";

/**
 * Remove the xmlns attribute when present.
 *
 * @example
 * <svg viewBox="0 0 100 50" xmlns="http://www.w3.org/2000/svg">
 *   ↓
 * <svg viewBox="0 0 100 50">
 */
export const fn: Plugin = () => {
	return {
		element: {
			enter(node) {
				if (node.name === "svg") {
					delete node.attributes.xmlns;
				}
			},
		},
	};
};
