import type { Plugin } from "../types/plugins.js";
import { attrsGroups } from "./_collections.js";

export const name = "removeEmptyAttrs";
export const description = "removes empty attributes";

/**
 * Remove attributes with empty values.
 */
export const fn: Plugin = () => {
	return {
		element: {
			enter: (node) => {
				for (const [name, value] of Object.entries(node.attributes)) {
					if (
						value === "" &&
						// empty conditional processing attributes prevents elements from rendering
						!attrsGroups.conditionalProcessing.has(name)
					) {
						delete node.attributes[name];
					}
				}
			},
		},
	};
};
