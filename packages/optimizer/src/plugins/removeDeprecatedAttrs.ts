import * as csswhat from "css-what";
import { collectStylesheet } from "../style.js";
import type { Stylesheet } from "../types/css.js";
import type { Plugin } from "../types/plugins.js";
import type { XastElement } from "../types/xast.js";
import { attrsGroupsDeprecated, elems } from "./_collections.js";

export interface RemoveDeprecatedAttrsParams {
	removeUnsafe?: boolean;
}

export const name = "removeDeprecatedAttrs";
export const description = "removes deprecated attributes";

function extractAttributesInStylesheet(stylesheet: Stylesheet): Set<string> {
	const attributesInStylesheet = new Set();

	stylesheet.rules.forEach((rule) => {
		const selectors = csswhat.parse(rule.selector);
		selectors.forEach((subselector) => {
			subselector.forEach((segment) => {
				if (segment.type !== "attribute") {
					return;
				}

				attributesInStylesheet.add(segment.name);
			});
		});
	});

	return attributesInStylesheet;
}

/**
 * @param {{ safe?: Set<string>; unsafe?: Set<string> }|undefined} deprecatedAttrs
 * @param {import('../types.js').DefaultPlugins['removeDeprecatedAttrs']} params
 */
function processAttributes(
	node: XastElement,
	deprecatedAttrs,
	params,
	attributesInStylesheet: Set<string>,
) {
	if (!deprecatedAttrs) {
		return;
	}

	if (deprecatedAttrs.safe) {
		deprecatedAttrs.safe.forEach((name) => {
			if (attributesInStylesheet.has(name)) {
				return;
			}
			delete node.attributes[name];
		});
	}

	if (params.removeUnsafe && deprecatedAttrs.unsafe) {
		deprecatedAttrs.unsafe.forEach((name) => {
			if (attributesInStylesheet.has(name)) {
				return;
			}
			delete node.attributes[name];
		});
	}
}

/**
 * Remove deprecated attributes.
 */
export const fn: Plugin<RemoveDeprecatedAttrsParams> = (root, params) => {
	const stylesheet = collectStylesheet(root);
	const attributesInStylesheet = extractAttributesInStylesheet(stylesheet);

	return {
		element: {
			enter(node) {
				const elemConfig = elems[node.name];
				if (!elemConfig) {
					return;
				}

				// Special cases

				// Removing deprecated xml:lang is safe when the lang attribute exists.
				if (
					elemConfig.attrsGroups.has("core") &&
					node.attributes["xml:lang"] &&
					!attributesInStylesheet.has("xml:lang") &&
					node.attributes.lang
				) {
					delete node.attributes["xml:lang"];
				}

				// General cases

				elemConfig.attrsGroups.forEach((attrsGroup) => {
					processAttributes(
						node,
						attrsGroupsDeprecated[attrsGroup],
						params,
						attributesInStylesheet,
					);
				});

				processAttributes(
					node,
					elemConfig.deprecated,
					params,
					attributesInStylesheet,
				);
			},
		},
	};
};
