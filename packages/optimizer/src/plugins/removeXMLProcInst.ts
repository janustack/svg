import type { Plugin } from "../types/plugins.js";
import { detachNodeFromParent } from "../xast.js";

export const name = "removeXMLProcInst";
export const description = "removes XML processing instructions";

/**
 * Remove XML Processing Instruction.
 *
 * @example
 * <?xml version="1.0" encoding="utf-8"?>
 */
export const fn: Plugin = () => {
	return {
		instruction: {
			enter(node, parentNode) {
				if (node.name === "xml") {
					detachNodeFromParent(node, parentNode);
				}
			},
		},
	};
};
