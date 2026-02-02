import { collectStylesheet, computeStyle } from "../style.js";
import type { Plugin } from "../types/plugins.js";
import { includesUrlReference } from "../utils/tools.js";
import { intersects, js2path, path2js } from "./_path.js";

export interface MergePathsParams {
	floatPrecision?: number;
	force?: boolean;
	noSpaceAfterFlags?: boolean;
}

export const name = "mergePaths";
export const description = "merges multiple paths in one if possible";

function elementHasUrl(
	computedStyle: ComputedStyles,
	attributeName: string,
): boolean {
	const style = computedStyle[attributeName];

	if (style?.type === "static") {
		return includesUrlReference(style.value);
	}

	return false;
}

/**
 * Merge multiple Paths into one.
 */
export const fn: Plugin<MergePathsParams> = (root, params) => {
	const {
		force = false,
		floatPrecision = 3,
		noSpaceAfterFlags = false, // a20 60 45 0 1 30 20 → a20 60 45 0130 20
	} = params;
	const stylesheet = collectStylesheet(root);

	return {
		element: {
			enter: (node) => {
				if (node.children.length <= 1) {
					return;
				}

				const elementsToRemove: XastChild[] = [];
				let prevChild = node.children[0];
				let prevPathData = null;

				/**
				 * @param {ReadonlyArray<import("../types.js").PathDataItem>} pathData
				 */
				const updatePreviousPath = (child: XastElement, pathData) => {
					js2path(child, pathData, {
						floatPrecision,
						noSpaceAfterFlags,
					});
					prevPathData = null;
				};

				for (let i = 1; i < node.children.length; i++) {
					const child = node.children[i];

					if (
						prevChild.type !== "element" ||
						prevChild.name !== "path" ||
						prevChild.children.length !== 0 ||
						prevChild.attributes.d == null
					) {
						if (prevPathData && prevChild.type === "element") {
							updatePreviousPath(prevChild, prevPathData);
						}
						prevChild = child;
						continue;
					}

					if (
						child.type !== "element" ||
						child.name !== "path" ||
						child.children.length !== 0 ||
						child.attributes.d == null
					) {
						if (prevPathData) {
							updatePreviousPath(prevChild, prevPathData);
						}
						prevChild = child;
						continue;
					}

					const computedStyle = computeStyle(stylesheet, child);
					if (
						computedStyle["marker-start"] ||
						computedStyle["marker-mid"] ||
						computedStyle["marker-end"] ||
						computedStyle["clip-path"] ||
						computedStyle.mask ||
						computedStyle["mask-image"] ||
						["fill", "filter", "stroke"].some((attributeName) =>
							elementHasUrl(computedStyle, attributeName),
						)
					) {
						if (prevPathData) {
							updatePreviousPath(prevChild, prevPathData);
						}
						prevChild = child;
						continue;
					}
					const childAttrs = Object.keys(child.attributes);
					if (childAttrs.length !== Object.keys(prevChild.attributes).length) {
						if (prevPathData) {
							updatePreviousPath(prevChild, prevPathData);
						}
						prevChild = child;
						continue;
					}

					const areAttrsEqual = childAttrs.some((attr) => {
						return (
							attr !== "d" &&
							prevChild.type === "element" &&
							prevChild.attributes[attr] !== child.attributes[attr]
						);
					});

					if (areAttrsEqual) {
						if (prevPathData) {
							updatePreviousPath(prevChild, prevPathData);
						}
						prevChild = child;
						continue;
					}

					const hasPrevPath = prevPathData != null;
					const currentPathData = path2js(child);
					prevPathData = prevPathData ?? path2js(prevChild);

					if (force || !intersects(prevPathData, currentPathData)) {
						prevPathData.push(...currentPathData);
						elementsToRemove.push(child);
						continue;
					}

					if (hasPrevPath) {
						updatePreviousPath(prevChild, prevPathData);
					}

					prevChild = child;
					prevPathData = null;
				}

				if (prevPathData && prevChild.type === "element") {
					updatePreviousPath(prevChild, prevPathData);
				}

				node.children = node.children.filter(
					(child) => !elementsToRemove.includes(child),
				);
			},
		},
	};
};
