import * as csstree from "css-tree";
import type { Plugin, PluginInfo } from "../types/plugins.js";
import type { XastElement } from "../types/xast.js";
import { referencesProps } from "./_collections.js";

export interface PrefixIdsParams {
	delim?: string;
	prefix?: boolean | string | ((node: XastElement, info: PluginInfo) => string);
	prefixClassNames?: boolean;
	prefixIds?: boolean;
}

export const name = "prefixIds";
export const description = "prefix IDs";

/**
 * Extract basename from path.
 */
function getBasename(path: string): string {
	// extract everything after latest slash or backslash
	const matched = /[/\\]?([^/\\]+)$/.exec(path);
	if (matched) {
		return matched[1];
	}
	return "";
}

/**
 * Escapes a string for being used as ID.
 */
function escapeIdentifierName(string: string): string {
	return string.replace(/[. ]/g, "_");
}

function unquote(string: string): string {
	if (
		(string.startsWith('"') && string.endsWith('"')) ||
		(string.startsWith("'") && string.endsWith("'"))
	) {
		return string.slice(1, -1);
	}
	return string;
}

/**
 * Prefix the given string, unless it already starts with the generated prefix.
 *
 * @param {(id: string) => string} prefixGenerator Function to generate a prefix.
 * @param body An arbitrary string.
 * @returns {The given string with a prefix prepended to it.
 */
function prefixId(prefixGenerator, body: string): string {
	const prefix = prefixGenerator(body);
	if (body.startsWith(prefix)) {
		return body;
	}
	return prefix + body;
}

/**
 * Insert the prefix in a reference string. A reference string is already
 * prefixed with #, so the prefix is inserted after the first character.
 *
 * @param {(id: string) => string} prefixGenerator Function to generate a prefix.
 * @param reference An arbitrary string, should start with "#".
 * @returns The given string with a prefix inserted, or null if the string did not start with "#".
 */
function prefixReference(prefixGenerator, reference: string): string | null {
	if (reference.startsWith("#")) {
		return `#${prefixId(prefixGenerator, reference.slice(1))}`;
	}
	return null;
}

/**
 * Generates a prefix for the given string.
 *
 * @param body An arbitrary string.
 * @param node XML node that the identifier belongs to.
 * @param info
 * @param {((node: import('../types.js').XastElement, info: import('../types.js').PluginInfo) => string) | string | boolean | undefined} prefixGenerator Some way of obtaining a prefix.
 * @param delim Content to insert between the prefix and original value.
 * @param history Map of previously generated prefixes to IDs.
 * @returns A generated prefix.
 */
function generatePrefix(
	body: string,
	node: XastElement,
	info: PluginInfo,
	prefixGenerator,
	delim: string,
	history: Map<string, string>,
): string {
	if (typeof prefixGenerator === "function") {
		let prefix = history.get(body);

		if (prefix != null) {
			return prefix;
		}

		prefix = prefixGenerator(node, info) + delim;
		history.set(body, prefix);
		return prefix;
	}

	if (typeof prefixGenerator === "string") {
		return prefixGenerator + delim;
	}

	if (prefixGenerator === false) {
		return "";
	}

	if (info.path != null && info.path.length > 0) {
		return escapeIdentifierName(getBasename(info.path)) + delim;
	}

	return `prefix${delim}`;
}

/**
 * Prefixes identifiers
 */
export const fn: Plugin<PrefixIdsParams> = (_root, params, info) => {
	const {
		delim = "__",
		prefix,
		prefixIds = true,
		prefixClassNames = true,
	} = params;

	const prefixMap = new Map<string, string>();

	return {
		element: {
			enter(node) {
				/**
				 * @param id A node identifier or class.
				 * @returns Given string with a prefix inserted, or null if the string did not start with "#".
				 */
				const prefixGenerator = (id: string): string =>
					generatePrefix(id, node, info, prefix, delim, prefixMap);

				// prefix id/class selectors and url() references in styles
				if (node.name === "style") {
					// skip empty <style/> elements
					if (node.children.length === 0) {
						return;
					}

					for (const child of node.children) {
						if (child.type !== "text" && child.type !== "cdata") {
							continue;
						}

						const cssText = child.value;
						let cssAst: csstree.CssNode | null;
						try {
							cssAst = csstree.parse(cssText, {
								parseValue: true,
								parseCustomProperty: false,
							});
						} catch {
							return;
						}

						csstree.walk(cssAst, (node) => {
							if (
								(prefixIds && node.type === "IdSelector") ||
								(prefixClassNames && node.type === "ClassSelector")
							) {
								node.name = prefixId(prefixGenerator, node.name);
								return;
							}
							if (node.type === "Url" && node.value.length > 0) {
								const prefixed = prefixReference(
									prefixGenerator,
									unquote(node.value),
								);
								if (prefixed != null) {
									node.value = prefixed;
								}
							}
						});

						child.value = csstree.generate(cssAst);
					}
				}

				// prefix an ID attribute value
				if (
					prefixIds &&
					node.attributes.id != null &&
					node.attributes.id.length !== 0
				) {
					node.attributes.id = prefixId(prefixGenerator, node.attributes.id);
				}

				// prefix a class attribute value
				if (
					prefixClassNames &&
					node.attributes.class != null &&
					node.attributes.class.length !== 0
				) {
					node.attributes.class = node.attributes.class
						.split(/\s+/)
						.map((name) => prefixId(prefixGenerator, name))
						.join(" ");
				}

				// prefix an href attribute value
				// xlink:href is deprecated, must be still supported
				for (const name of ["href", "xlink:href"]) {
					if (
						node.attributes[name] != null &&
						node.attributes[name].length !== 0
					) {
						const prefixed = prefixReference(
							prefixGenerator,
							node.attributes[name],
						);
						if (prefixed != null) {
							node.attributes[name] = prefixed;
						}
					}
				}

				// prefix a URL attribute value
				for (const name of referencesProps) {
					if (
						node.attributes[name] != null &&
						node.attributes[name].length !== 0
					) {
						node.attributes[name] = node.attributes[name].replace(
							/\burl\((["'])?(#.+?)\1\)/gi,
							(match, _, url) => {
								const prefixed = prefixReference(prefixGenerator, url);
								if (prefixed == null) {
									return match;
								}
								return `url(${prefixed})`;
							},
						);
					}
				}

				// prefix begin/end attribute value
				for (const name of ["begin", "end"]) {
					if (
						node.attributes[name] != null &&
						node.attributes[name].length !== 0
					) {
						const parts = node.attributes[name].split(/\s*;\s+/).map((val) => {
							if (val.endsWith(".end") || val.endsWith(".start")) {
								const [id, postfix] = val.split(".");
								return `${prefixId(prefixGenerator, id)}.${postfix}`;
							}
							return val;
						});
						node.attributes[name] = parts.join("; ");
					}
				}
			},
		},
	};
};
