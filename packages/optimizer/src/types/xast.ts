export type XastCdata = {
	type: "cdata";
	value: string;
};

export type XastChild =
	| XastCdata
	| XastComment
	| XastDoctype
	| XastElement
	| XastInstruction
	| XastText;

export type XastComment = {
	type: "comment";
	value: string;
};

export type XastDoctype = {
	data: {
		doctype: string;
	};
	name: string;
	type: "doctype";
};

export type XastElement = {
	attributes: Record<string, string>;
	children: XastChild[];
	name: string;
	type: "element";
};

export type XastInstruction = {
	name: string;
	type: "instruction";
	value: string;
};

export type XastNode = XastChild | XastRoot;

export type XastParent = XastElement | XastRoot;

export type XastRoot = {
	children: XastChild[];
	type: "root";
};

export type XastText = {
	type: "text";
	value: string;
};
