import { collectStylesheet, computeStyle } from "../style.js";
import type { Plugin } from "../types/plugins.js";
import { hasScripts } from "../utils/tools.js";
import { visit, visitSkip } from "../utils/visit.js";
import { detachNodeFromParent } from "../xast.js";
import { elemsGroups } from "./_collections.js";

export interface RemoveUselessStrokeAndFillParams {
	fill?: boolean;
	removeNone?: boolean;
	stroke?: boolean;
}

export const name = "removeUselessStrokeAndFill";
export const description = "removes useless stroke and fill attributes";

/**
 * Remove useless stroke and fill attrs.
 */
export const fn: Plugin<RemoveUselessStrokeAndFillParams> = (root, params) => {
	const {
		stroke: removeStroke = true,
		fill: removeFill = true,
		removeNone = false,
	} = params;

	// style and script elements deoptimize this plugin
	let hasStyleOrScript = false;
	visit(root, {
		element: {
			enter: (node) => {
				if (node.name === "style" || hasScripts(node)) {
					hasStyleOrScript = true;
				}
			},
		},
	});
	if (hasStyleOrScript) {
		return null;
	}

	const stylesheet = collectStylesheet(root);

	return {
		element: {
			enter: (node, parentNode) => {
				// id attribute deoptimize the whole subtree
				if (node.attributes.id != null) {
					return visitSkip;
				}
				if (!elemsGroups.shape.has(node.name)) {
					return;
				}
				const computedStyle = computeStyle(stylesheet, node);
				const stroke = computedStyle.stroke;
				const strokeOpacity = computedStyle["stroke-opacity"];
				const strokeWidth = computedStyle["stroke-width"];
				const markerEnd = computedStyle["marker-end"];
				const fill = computedStyle.fill;
				const fillOpacity = computedStyle["fill-opacity"];
				const computedParentStyle =
					parentNode.type === "element"
						? computeStyle(stylesheet, parentNode)
						: null;
				const parentStroke =
					computedParentStyle == null ? null : computedParentStyle.stroke;

				// remove stroke*
				if (removeStroke) {
					if (
						stroke == null ||
						(stroke.type === "static" && stroke.value === "none") ||
						(strokeOpacity != null &&
							strokeOpacity.type === "static" &&
							strokeOpacity.value === "0") ||
						(strokeWidth != null &&
							strokeWidth.type === "static" &&
							strokeWidth.value === "0")
					) {
						// stroke-width may affect the size of marker-end
						// marker is not visible when stroke-width is 0
						if (
							(strokeWidth != null &&
								strokeWidth.type === "static" &&
								strokeWidth.value === "0") ||
							markerEnd == null
						) {
							for (const name of Object.keys(node.attributes)) {
								if (name.startsWith("stroke")) {
									delete node.attributes[name];
								}
							}
							// set explicit none to not inherit from parent
							if (
								parentStroke != null &&
								parentStroke.type === "static" &&
								parentStroke.value !== "none"
							) {
								node.attributes.stroke = "none";
							}
						}
					}
				}

				// remove fill*
				if (removeFill) {
					if (
						(fill != null && fill.type === "static" && fill.value === "none") ||
						(fillOpacity != null &&
							fillOpacity.type === "static" &&
							fillOpacity.value === "0")
					) {
						for (const name of Object.keys(node.attributes)) {
							if (name.startsWith("fill-")) {
								delete node.attributes[name];
							}
						}
						if (
							fill == null ||
							(fill.type === "static" && fill.value !== "none")
						) {
							node.attributes.fill = "none";
						}
					}
				}

				if (removeNone) {
					if (
						(stroke == null || node.attributes.stroke === "none") &&
						((fill != null &&
							fill.type === "static" &&
							fill.value === "none") ||
							node.attributes.fill === "none")
					) {
						detachNodeFromParent(node, parentNode);
					}
				}
			},
		},
	};
};
