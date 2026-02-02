import type { DataURI } from "../types/config.js";

const SVG_DATA_URI_PREFIX = "data:image/svg+xml";
const SVG_DATA_URI_REGEX =
	/data:image\/svg\+xml(;charset=[^;,]*)?(;base64)?,(.*)/;

/**
 * Encode plain SVG data string into Data URI string.
 */
export function encodeSVGDataURI(
	input: string,
	encoding: DataURI = "base64",
): string {
	switch (encoding) {
		case "base64":
			return `${SVG_DATA_URI_PREFIX};base64,${btoa(input)}`;
		case "raw":
			return `${SVG_DATA_URI_PREFIX},${input}`;
		case "uri":
			return `${SVG_DATA_URI_PREFIX},${encodeURIComponent(input)}`;
	}
}

/**
 * Decode SVG Data URI string into plain SVG string.
 */
export function decodeSVGDataURI(input: string): string {
	const match = SVG_DATA_URI_REGEX.exec(input);
	if (!match) return input;

	const data = match[3];

	if (match[2]) {
		// base64
		return atob(data);
	}

	if (data.charAt(0) === "%") return decodeURIComponent(data);
	if (data.charAt(0) === "<") return data;

	return input;
}
