import type { PluginConfig } from "./plugins.js";

export type Config = {
	/** Can be used by plugins, for example prefixIds. */
	path?: string;
	/** Pass over SVGs multiple times to ensure all optimizations are applied. */
	multipass?: boolean;
	/**
	 * Precision of floating point numbers. Will be passed to each plugin that
	 * supports this param.
	 */
	floatPrecision?: number;
	/**
	 * Plugins configuration. By default SVGO uses `preset-default`, but may
	 * contain builtin or custom plugins.
	 */
	plugins?: PluginConfig[];
	/** Options for rendering optimized SVG from AST. */
	js2svg?: StringifyOptions;
	/** Output as Data URI string. */
	datauri?: DataURI;
};

export type DataURI = "base64" | "uri" | "raw";

export type Output = {
	data: string;
};

export type StringifyOptions = {
	doctypeStart?: string;
	doctypeEnd?: string;
	procInstStart?: string;
	procInstEnd?: string;
	tagOpenStart?: string;
	tagOpenEnd?: string;
	tagCloseStart?: string;
	tagCloseEnd?: string;
	tagShortStart?: string;
	tagShortEnd?: string;
	attrStart?: string;
	attrEnd?: string;
	commentStart?: string;
	commentEnd?: string;
	cdataStart?: string;
	cdataEnd?: string;
	textStart?: string;
	textEnd?: string;
	indent?: number | string;
	regEntities?: RegExp;
	regValEntities?: RegExp;
	encodeEntity?: (char: string) => string;
	pretty?: boolean;
	useShortTags?: boolean;
	eol?: "lf" | "crlf";
	finalNewline?: boolean;
};
