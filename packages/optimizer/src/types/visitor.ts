import type {
	XastCdata,
	XastComment,
	XastDoctype,
	XastElement,
	XastInstruction,
	XastParent,
	XastRoot,
	XastText,
} from "./xast.js";

export type VisitorNode<Node> = {
	enter?: (node: Node, parentNode: XastParent) => undefined | symbol;
	exit?: (node: Node, parentNode: XastParent) => void;
};

export type VisitorRoot = {
	enter?: (node: XastRoot, parentNode: null) => void;
	exit?: (node: XastRoot, parentNode: null) => void;
};

export type Visitor = {
	cdata?: VisitorNode<XastCdata>;
	comment?: VisitorNode<XastComment>;
	doctype?: VisitorNode<XastDoctype>;
	element?: VisitorNode<XastElement>;
	instruction?: VisitorNode<XastInstruction>;
	root?: VisitorRoot;
	text?: VisitorNode<XastText>;
};
