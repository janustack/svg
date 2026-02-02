import { mapNodesToParents } from "./map-nodes-to-parents.js";
import type { Options } from "css-select";
import type { XastElement, XastNode, XastParent } from "../types/xast.js";

type NodeWithChildren = XastNode & { children?: any };
type Adapter = Required<Options<NodeWithChildren, XastElement>>["adapter"];

const isTag: Adapter["isTag"] = (node) => {
	return node.type === "element";
};

const existsOne: Adapter["existsOne"] = (test, elems) => {
	return elems.some((elem) => {
		return isTag(elem) && (test(elem) || existsOne(test, getChildren(elem)));
	});
};

const getAttributeValue: Adapter["getAttributeValue"] = (elem, name) => {
	return elem.attributes[name];
};

const getChildren: Adapter["getChildren"] = (node) => {
	return node.children || [];
};

const getName: Adapter["getName"] = (elemAst) => {
	return elemAst.name;
};

const getText: Adapter["getText"] = (node) => {
	if (node.children[0].type === "text" || node.children[0].type === "cdata") {
		return node.children[0].value;
	}
	return "";
};

const hasAttrib: Adapter["hasAttrib"] = (elem, name) => {
	return elem.attributes[name] !== undefined;
};

const findAll: Adapter["findAll"] = (test, elems) => {
	const result: any[] = [];
	for (const elem of elems) {
		if (isTag(elem)) {
			if (test(elem)) {
				result.push(elem);
			}
			result.push(...findAll(test, getChildren(elem)));
		}
	}
	return result;
};

const findOne: Adapter["findOne"] = (test, elems) => {
	for (const elem of elems) {
		if (isTag(elem)) {
			if (test(elem)) {
				return elem;
			}
			const result = findOne(test, getChildren(elem));
			if (result) {
				return result;
			}
		}
	}
	return null;
};

export function createAdapter(
	relativeNode: XastParent,
	parents?: Map<XastNode, XastParent>,
): Adapter {
	const getParent: Adapter["getParent"] = (node) => {
		if (!parents) {
			parents = mapNodesToParents(relativeNode);
		}

		return parents.get(node) || null;
	};

	const getSiblings = (elem: any): any => {
		const parent = getParent(elem);
		return parent ? getChildren(parent) : [];
	};

	const removeSubsets = (nodes: any): any => {
		let idx = nodes.length;
		let node: any;
		let ancestor: any;
		let replace: boolean;
		// Check if each node (or one of its ancestors) is already contained in the
		// array.
		while (--idx > -1) {
			node = ancestor = nodes[idx];
			// Temporarily remove the node under consideration
			nodes[idx] = null;
			replace = true;
			while (ancestor) {
				if (nodes.includes(ancestor)) {
					replace = false;
					nodes.splice(idx, 1);
					break;
				}
				ancestor = getParent(ancestor);
			}
			// If the node has been found to be unique, re-insert it.
			if (replace) {
				nodes[idx] = node;
			}
		}
		return nodes;
	};

	return {
		isTag,
		existsOne,
		getAttributeValue,
		getChildren,
		getName,
		getParent,
		getSiblings,
		getText,
		hasAttrib,
		removeSubsets,
		findAll,
		findOne,
	};
}
