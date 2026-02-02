import type { Plugin } from "../types/plugins.js";
import {
	attrsGroups,
	inheritableAttrs,
	presentationNonInheritableGroupAttrs,
} from "./_collections.js";

export const name = "removeNonInheritableGroupAttrs";
export const description =
	"removes non-inheritable group's presentational attributes";

/**
 * Remove non-inheritable group's "presentation" attributes.
 */
export const fn: Plugin = () => {
	return {
		element: {
			enter(node) {
				if (node.name === "g") {
					for (const name of Object.keys(node.attributes)) {
						if (
							attrsGroups.presentation.has(name) &&
							!inheritableAttrs.has(name) &&
							!presentationNonInheritableGroupAttrs.has(name)
						) {
							delete node.attributes[name];
						}
					}
				}
			},
		},
	};
};
