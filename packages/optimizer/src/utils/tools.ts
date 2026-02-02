import { attrsGroups, referencesProps } from "../plugins/_collections.js";
import type { PathDataCommand } from "../types/path.js";
import type { XastElement } from "../types/xast.js";
import { removeLeadingZero } from "./math.js";

const REG_REFERENCE_BEGIN = /(\w+)\.[a-zA-Z]/;
const REG_REFERENCE_HREF = /^#(.+?)$/;
const REG_REFERENCE_URL = /\burl\((["'])?#(.+?)\1\)/g;

const hasScriptsEventAttrs = [
	...attrsGroups.animationEvent,
	...attrsGroups.documentEvent,
	...attrsGroups.documentElementEvent,
	...attrsGroups.globalEvent,
	...attrsGroups.graphicalEvent,
];

export type CleanupOutDataParams = {
	leadingZero?: boolean;
	negativeExtraSpace?: boolean;
	noSpaceAfterFlags?: boolean;
};

/**
 * Convert a row of numbers to an optimized string view.
 *
 * @example
 * [0, -1, .5, .5] → "0-1 .5.5"
 */
export function cleanupOutData(
	data: ReadonlyArray<number>,
	params: CleanupOutDataParams,
	command?: PathDataCommand,
): string {
	let str: string = "";
	let delimiter: string;
	let prev: number;

	data.forEach((item, i) => {
		// space delimiter by default
		delimiter = " ";

		// no extra space in front of first number
		if (i === 0) {
			delimiter = "";
		}

		// no extra space after arc command flags (large-arc and sweep flags)
		// a20 60 45 0 1 30 20 → a20 60 45 0130 20
		if (params.noSpaceAfterFlags && (command === "A" || command === "a")) {
			const pos = i % 7;
			if (pos === 4 || pos === 5) {
				delimiter = "";
			}
		}

		// remove floating-point numbers leading zeros
		// 0.5 → .5
		// -0.5 → -.5
		const itemStr: string = params.leadingZero
			? removeLeadingZero(item)
			: item.toString();

		// no extra space in front of negative number or
		// in front of a floating number if a previous number is floating too
		if (
			params.negativeExtraSpace &&
			delimiter !== "" &&
			(item < 0 || (itemStr.charAt(0) === "." && prev % 1 !== 0))
		) {
			delimiter = "";
		}
		// save prev item value
		prev = item;
		str += delimiter + itemStr;
	});
	return str;
}

/**
 * If the current node contains any scripts. This does not check parents or
 * children of the node, only the properties and attributes of the node itself.
 *
 * @param node Current node to check against.
 * @returns If the current node contains scripts.
 */
export function hasScripts(node: XastElement): boolean {
	if (node.name === "script" && node.children.length !== 0) {
		return true;
	}

	if (node.name === "a") {
		const hasJsLinks = Object.entries(node.attributes).some(
			([attrKey, attrValue]) =>
				(attrKey === "href" || attrKey.endsWith(":href")) &&
				attrValue != null &&
				attrValue.trimStart().startsWith("javascript:"),
		);

		if (hasJsLinks) {
			return true;
		}
	}

	return hasScriptsEventAttrs.some((attr) => node.attributes[attr] != null);
}

/**
 * For example, a string that contains one or more of following would match and
 * return true:
 *
 * * `url(#gradient001)`
 * * `url('#gradient001')`
 *
 * @returns If the given string includes a URL reference.
 */
export function includesUrlReference(body: string): boolean {
	return new RegExp(REG_REFERENCE_URL).test(body);
}

export function findReferences(attribute: string, value: string): string[] {
	const results = [];

	if (referencesProps.has(attribute)) {
		const matches = value.matchAll(REG_REFERENCE_URL);
		for (const match of matches) {
			results.push(match[2]);
		}
	}

	if (attribute === "href" || attribute.endsWith(":href")) {
		const match = REG_REFERENCE_HREF.exec(value);
		if (match != null) {
			results.push(match[1]);
		}
	}

	if (attribute === "begin") {
		const match = REG_REFERENCE_BEGIN.exec(value);
		if (match != null) {
			results.push(match[1]);
		}
	}

	return results.map((body) => decodeURI(body));
}
