import sax from "@janustack/sax";
import { SVGOParserError } from "./error.js";
import { textElems } from "./plugins/_collections.js";
import type {
	XastCdata,
	XastChild,
	XastComment,
	XastDoctype,
	XastElement,
	XastInstruction,
	XastParent,
	XastRoot,
	XastText,
} from "./types/xast.js";

const ENTITY_DECLARATION_REGEX =
	/<!ENTITY\s+(\S+)\s+(?:'([^']+)'|"([^"]+)")\s*>/g;

const config = {
	strict: true,
	trim: false,
	normalize: false,
	lowercase: true,
	xmlns: true,
	position: true,
	unparsedEntities: true,
};

/**
 * Convert SVG (XML) string to SVG-as-JS object.
 */
export function parse(source: string, from?: string): XastRoot {
	const root: XastRoot = { type: "root", children: [] };
	let current: XastParent = root;
	const stack: XastParent[] = [root];

	function appendNode(node: XastChild): void {
		current.children.push(node);
	}

	const parser = sax.parser(config.strict, config);

	parser.onDoctype = (doctype: string) => {
		const node: XastDoctype = {
			type: "doctype",
			name: "svg",
			data: {
				doctype,
			},
		};

		appendNode(node);

		const subsetStart = doctype.indexOf("[");
		if (subsetStart >= 0) {
			ENTITY_DECLARATION_REGEX.lastIndex = subsetStart;
			let entityMatch = ENTITY_DECLARATION_REGEX.exec(source);
			while (entityMatch != null) {
				parser.ENTITIES[entityMatch[1]] = entityMatch[2] ?? entityMatch[3];
				entityMatch = ENTITY_DECLARATION_REGEX.exec(source);
			}
		}
	};

	parser.onProcessingInstruction = (data) => {
		const node: XastInstruction = {
			type: "instruction",
			name: data.name,
			value: data.body,
		};

		appendNode(node);
	};

	parser.onComment = (comment) => {
		const node: XastComment = {
			type: "comment",
			value: comment.trim(),
		};

		appendNode(node);
	};

	parser.onCdata = (cdata) => {
		const node: XastCdata = {
			type: "cdata",
			value: cdata,
		};

		appendNode(node);
	};

	parser.onOpenTag = (tag) => {
		const element: XastElement = {
			type: "element",
			name: tag.name,
			attributes: {},
			children: [],
		};

		for (const [name, attribute] of Object.entries(tag.attributes)) {
			element.attributes[name] = attribute.value;
		}

		appendNode(element);
		current = element;
		stack.push(element);
	};

	parser.onText = (text) => {
		if (current.type === "element") {
			// prevent trimming of meaningful whitespace inside textual tags
			if (textElems.has(current.name)) {
				const node: XastText = {
					type: "text",
					value: text,
				};
				appendNode(node);
			} else {
				const value = text.trim();

				if (value !== "") {
					const node: XastText = {
						type: "text",
						value,
					};
					appendNode(node);
				}
			}
		}
	};

	parser.onCloseTag = () => {
		stack.pop();
		current = stack[stack.length - 1];
	};

	parser.onError = (err) => {
		const reason = err.message.split("\n")[0];

		const error = new SVGOParserError(
			reason,
			parser.lineNumber + 1,
			parser.columnNumber,
			source,
			from,
		);

		if (err.message.includes("Unexpected end")) {
			throw error;
		}
	};

	parser.write(source).close();

	return root;
}
