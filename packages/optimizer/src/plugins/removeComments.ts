import type { Plugin } from "../types/plugins.js";
import { detachNodeFromParent } from "../xast.js";

export interface RemoveCommentsParams {
	/** Patterns of comments to preserve. */
	preservePatterns?: false | ReadonlyArray<RegExp | string>;
}

export const name = "removeComments";
export const description = "removes comments";

/**
 * If a comment matches one of the following patterns, it will be
 * preserved by default. Particularly for copyright/license information.
 */
const DEFAULT_PRESERVE_PATTERNS = [/^!/];

/**
 * Remove comments.
 *
 * @example
 * <!-- Generator: Adobe Illustrator 15.0.0, SVG Export
 * Plug-In . SVG Version: 6.00 Build 0)  -->
 */
export const fn: Plugin<RemoveCommentsParams> = (_root, params) => {
	const { preservePatterns = DEFAULT_PRESERVE_PATTERNS } = params;

	return {
		comment: {
			enter(node, parentNode) {
				if (preservePatterns) {
					if (!Array.isArray(preservePatterns)) {
						throw new Error(
							`Expected array in removeComments preservePatterns parameter but received ${preservePatterns}`,
						);
					}

					const matches = preservePatterns.some((pattern) => {
						return new RegExp(pattern).test(node.value);
					});

					if (matches) {
						return;
					}
				}

				detachNodeFromParent(node, parentNode);
			},
		},
	};
};
