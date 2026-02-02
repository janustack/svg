import type { Visitor } from "../types/visitor.js";
import type { XastNode } from "../types/xast.js";

export const visitSkip = Symbol();

export function visit(
	node: XastNode,
	visitor: Visitor,
	parentNode?: any,
): void {
	const callbacks = visitor[node.type];
	if (callbacks?.enter) {
		// @ts-expect-error hard to infer
		const symbol = callbacks.enter(node, parentNode);
		if (symbol === visitSkip) {
			return;
		}
	}
	// visit root children
	if (node.type === "root") {
		// copy children array to not lose cursor when children is spliced
		for (const child of node.children) {
			visit(child, visitor, node);
		}
	}
	// visit element children if still attached to parent
	if (node.type === "element") {
		if (parentNode.children.includes(node)) {
			for (const child of node.children) {
				visit(child, visitor, node);
			}
		}
	}
	if (callbacks?.exit) {
		// @ts-expect-error hard to infer
		callbacks.exit(node, parentNode);
	}
}
