import type { XastElement, XastParent } from "./xast.js";

export type Specificity = [number, number, number];

export type StylesheetDeclaration = {
	name: string;
	value: string;
	important: boolean;
};

export type StylesheetRule = {
	dynamic: boolean;
	selector: string;
	specificity: Specificity;
	declarations: StylesheetDeclaration[];
};

export type Stylesheet = {
	rules: StylesheetRule[];
	parents: Map<XastElement, XastParent>;
};

export type StaticStyle = {
	type: "static";
	inherited: boolean;
	value: string;
};

export type DynamicStyle = {
	type: "dynamic";
	inherited: boolean;
};

export type ComputedStyles = Record<string, StaticStyle | DynamicStyle>;
