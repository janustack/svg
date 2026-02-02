import type { Plugin } from "../types/plugins.js";
import { detachNodeFromParent } from "../xast.js";

export interface RemoveElementsByAttrParams {
	class?: string | string[];
	id?: string | string[];
}

export const name = "removeElementsByAttr";
export const description = "removes arbitrary elements by ID or className";

/**
 * Remove arbitrary SVG elements by ID or className.
 *
 * @example id
 *     > single: remove element with ID of `elementID`
 *     ---
 *     removeElementsByAttr:
 *       id: 'elementID'
 *
 *     > list: remove multiple elements by ID
 *     ---
 *     removeElementsByAttr:
 *       id:
 *         - 'elementID'
 *         - 'anotherID'
 *
 * @example class
 *     > single: remove all elements with class of `elementClass`
 *     ---
 *     removeElementsByAttr:
 *       class: 'elementClass'
 *
 *     > list: remove all elements with class of `elementClass` or `anotherClass`
 *     ---
 *     removeElementsByAttr:
 *       class:
 *         - 'elementClass'
 *         - 'anotherClass'
 */
export const fn: Plugin<RemoveElementsByAttrParams> = (_root, params) => {
	const ids =
		params.id == null ? [] : Array.isArray(params.id) ? params.id : [params.id];
	const classes =
		params.class == null
			? []
			: Array.isArray(params.class)
				? params.class
				: [params.class];
	return {
		element: {
			enter(node, parentNode) {
				// remove element if it's `id` matches configured `id` params
				if (node.attributes.id != null && ids.length !== 0) {
					if (ids.includes(node.attributes.id)) {
						detachNodeFromParent(node, parentNode);
					}
				}
				// remove element if it's `class` contains any of the configured `class` params
				if (node.attributes.class && classes.length !== 0) {
					const classList = node.attributes.class.split(" ");
					for (const item of classes) {
						if (classList.includes(item)) {
							detachNodeFromParent(node, parentNode);
							break;
						}
					}
				}
			},
		},
	};
};
