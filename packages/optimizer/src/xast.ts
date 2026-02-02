import type { Options } from "css-select";
import { is, selectAll, selectOne } from "css-select";
import type {
	XastChild,
	XastElement,
	XastNode,
	XastParent,
} from "./types/xast.js";
import { createAdapter } from "./utils/css-select-adapter.js";

function createCssSelectOptions(
	relativeNode: XastParent,
	parents?: Map<XastNode, XastParent>,
): Options<XastNode & { children?: any }, XastElement> {
	return {
		adapter: createAdapter(relativeNode, parents),
		xmlMode: true,
	};
}
/**
 * @param node Element to query the children of.
 * @param selector CSS selector string.
 * @param parents
 * @returns All matching elements.
 */
export function querySelectorAll(
	node: XastParent,
	selector: string,
	parents?: Map<XastNode, XastParent>,
): XastChild[] {
	return selectAll(selector, node, createCssSelectOptions(node, parents));
}

/**
 * @param node Element to query the children of.
 * @returns First match, or null if there was no match.
 */
export function querySelector(
	node: XastParent,
	selector: string,
	parents?: Map<XastNode, XastParent>,
): XastChild | null {
	return selectOne(selector, node, createCssSelectOptions(node, parents));
}

export function matches(
	node: XastElement,
	selector: string,
	parents?: Map<XastNode, XastParent>,
): boolean {
	return is(node, selector, createCssSelectOptions(node, parents));
}

export function detachNodeFromParent(
	node: XastChild,
	parentNode: XastParent,
): void {
	// avoid splice to not break for loops
	parentNode.children = parentNode.children.filter((child) => child !== node);
}
