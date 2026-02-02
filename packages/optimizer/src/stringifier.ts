import { textElems } from "./plugins/_collections.js";
import type { StringifyOptions } from "./types/config.js";
import type {
	XastCdata,
	XastComment,
	XastDoctype,
	XastElement,
	XastInstruction,
	XastParent,
	XastRoot,
	XastText,
} from "./types/xast.js";

type Options = Required<StringifyOptions>;

export type State = {
	indent: string;
	indentLevel: number;
	textContext: XastElement | null;
};

function encodeEntity(char: string): string {
	return entities[char];
}

const defaults: Options = {
	doctypeStart: "<!DOCTYPE",
	doctypeEnd: ">",
	procInstStart: "<?",
	procInstEnd: "?>",
	tagOpenStart: "<",
	tagOpenEnd: ">",
	tagCloseStart: "</",
	tagCloseEnd: ">",
	tagShortStart: "<",
	tagShortEnd: "/>",
	attrStart: '="',
	attrEnd: '"',
	commentStart: "<!--",
	commentEnd: "-->",
	cdataStart: "<![CDATA[",
	cdataEnd: "]]>",
	textStart: "",
	textEnd: "",
	indent: 4,
	regEntities: /[&'"<>]/g,
	regValEntities: /[&"<>]/g,
	encodeEntity,
	pretty: false,
	useShortTags: true,
	eol: "lf",
	finalNewline: false,
};

const entities: Record<string, string> = {
	"&": "&amp;",
	"'": "&apos;",
	'"': "&quot;",
	">": "&gt;",
	"<": "&lt;",
};

/**
 * Converts XAST to SVG string.
 */
export function stringifySvg(
	data: XastRoot,
	userOptions: StringifyOptions = {},
): string {
	const config = { ...defaults, ...userOptions } as Options;
	const indent = config.indent;

	let newIndent = "    ";
	if (typeof indent === "number" && Number.isNaN(indent) === false) {
		newIndent = indent < 0 ? "\t" : " ".repeat(indent);
	} else if (typeof indent === "string") {
		newIndent = indent;
	}

	const state: State = {
		indent: newIndent,
		indentLevel: 0,
		textContext: null,
	};

	const eol = config.eol === "crlf" ? "\r\n" : "\n";
	if (config.pretty) {
		config.doctypeEnd += eol;
		config.procInstEnd += eol;
		config.commentEnd += eol;
		config.cdataEnd += eol;
		config.tagShortEnd += eol;
		config.tagOpenEnd += eol;
		config.tagCloseEnd += eol;
		config.textEnd += eol;
	}

	let svg = stringifyNode(data, config, state);
	if (config.finalNewline && svg.length > 0 && !svg.endsWith("\n")) {
		svg += eol;
	}

	return svg;
}

function stringifyNode(
	node: XastParent,
	config: Options,
	state: State,
): string {
	let svg = "";
	state.indentLevel++;

	for (const item of node.children) {
		switch (item.type) {
			case "element":
				svg += stringifyElement(item, config, state);
				break;
			case "text":
				svg += stringifyText(item, config, state);
				break;
			case "doctype":
				svg += stringifyDoctype(item, config);
				break;
			case "instruction":
				svg += stringifyInstruction(item, config);
				break;
			case "comment":
				svg += stringifyComment(item, config);
				break;
			case "cdata":
				svg += stringifyCdata(item, config, state);
		}
	}
	state.indentLevel--;
	return svg;
}

/**
 * Create indent string in accordance with the current node level.
 */
function createIndent(config: Options, state: State): string {
	let indent = "";
	if (config.pretty && state.textContext == null) {
		indent = state.indent.repeat(state.indentLevel - 1);
	}
	return indent;
}

function stringifyDoctype(node: XastDoctype, config: Options): string {
	return config.doctypeStart + node.data.doctype + config.doctypeEnd;
}

function stringifyInstruction(node: XastInstruction, config: Options): string {
	return `${config.procInstStart}${node.name} ${node.value}${config.procInstEnd}`;
}

function stringifyComment(node: XastComment, config: Options): string {
	return config.commentStart + node.value + config.commentEnd;
}

function stringifyCdata(
	node: XastCdata,
	config: Options,
	state: State,
): string {
	return (
		createIndent(config, state) +
		config.cdataStart +
		node.value +
		config.cdataEnd
	);
}

function stringifyElement(
	node: XastElement,
	config: Options,
	state: State,
): string {
	// empty element and short tag
	if (node.children.length === 0) {
		if (config.useShortTags) {
			return (
				createIndent(config, state) +
				config.tagShortStart +
				node.name +
				stringifyAttributes(node, config) +
				config.tagShortEnd
			);
		}

		return (
			createIndent(config, state) +
			config.tagShortStart +
			node.name +
			stringifyAttributes(node, config) +
			config.tagOpenEnd +
			config.tagCloseStart +
			node.name +
			config.tagCloseEnd
		);
	}

	// non-empty element
	let tagOpenStart = config.tagOpenStart;
	let tagOpenEnd = config.tagOpenEnd;
	let tagCloseStart = config.tagCloseStart;
	let tagCloseEnd = config.tagCloseEnd;
	let openIndent = createIndent(config, state);
	let closeIndent = createIndent(config, state);

	if (state.textContext) {
		tagOpenStart = defaults.tagOpenStart;
		tagOpenEnd = defaults.tagOpenEnd;
		tagCloseStart = defaults.tagCloseStart;
		tagCloseEnd = defaults.tagCloseEnd;
		openIndent = "";
	} else if (textElems.has(node.name)) {
		tagOpenEnd = defaults.tagOpenEnd;
		tagCloseStart = defaults.tagCloseStart;
		closeIndent = "";
		state.textContext = node;
	}

	const children = stringifyNode(node, config, state);

	if (state.textContext === node) {
		state.textContext = null;
	}

	return (
		openIndent +
		tagOpenStart +
		node.name +
		stringifyAttributes(node, config) +
		tagOpenEnd +
		children +
		closeIndent +
		tagCloseStart +
		node.name +
		tagCloseEnd
	);
}

function stringifyAttributes(node: XastElement, config: Options): string {
	let attrs = "";
	for (const [name, value] of Object.entries(node.attributes)) {
		attrs += ` ${name}`;

		if (value !== undefined) {
			const encodedValue = value
				.toString()
				.replace(config.regValEntities, config.encodeEntity);
			attrs += config.attrStart + encodedValue + config.attrEnd;
		}
	}
	return attrs;
}

function stringifyText(node: XastText, config: Options, state: State): string {
	return (
		createIndent(config, state) +
		config.textStart +
		node.value.replace(config.regEntities, config.encodeEntity) +
		(state.textContext ? "" : config.textEnd)
	);
}
