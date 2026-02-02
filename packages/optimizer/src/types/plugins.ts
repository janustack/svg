import type { AddAttributesToSVGElementParams } from "../plugins/addAttributesToSVGElement.js";
import type { AddClassesToSVGElementParams } from "../plugins/addClassesToSVGElement.js";
import type { CleanupAttrsParams } from "../plugins/cleanupAttrs.js";
import type { CleanupIdsParams } from "../plugins/cleanupIds.js";
import type { CleanupListOfValuesParams } from "../plugins/cleanupListOfValues.js";
import type { CleanupNumericValuesParams } from "../plugins/cleanupNumericValues.js";
import type { ConvertColorsParams } from "../plugins/convertColors.js";
import type { ConvertPathDataParams } from "../plugins/convertPathData.js";
import type { ConvertShapeToPathParams } from "../plugins/convertShapeToPath.js";
import type { ConvertStyleToAttrsParams } from "../plugins/convertStyleToAttrs.js";
import type { ConvertTransformParams } from "../plugins/convertTransform.js";
import type { InlineStylesParams } from "../plugins/inlineStyles.js";
import type { MergePathsParams } from "../plugins/mergePaths.js";
import type { MinifyStylesParams } from "../plugins/minifyStyles.js";
import type { PrefixIdsParams } from "../plugins/prefixIds.js";
import type { RemoveAttrsParams } from "../plugins/removeAttrs.js";
import type { RemoveCommentsParams } from "../plugins/removeComments.js";
import type { RemoveDeprecatedAttrsParams } from "../plugins/removeDeprecatedAttrs.js";
import type { RemoveDescParams } from "../plugins/removeDesc.js";
import type { RemoveEditorsNSDataParams } from "../plugins/removeEditorsNSData.js";
import type { RemoveElementsByAttrParams } from "../plugins/removeElementsByAttr.js";
import type { RemoveEmptyTextParams } from "../plugins/removeEmptyText.js";
import type { RemoveHiddenElemsParams } from "../plugins/removeHiddenElems.js";
import type { RemoveUnknownsAndDefaultsParams } from "../plugins/removeUnknownsAndDefaults.js";
import type { RemoveUselessStrokeAndFillParams } from "../plugins/removeUselessStrokeAndFill.js";
import type { RemoveXlinkParams } from "../plugins/removeXlink.js";
import type { SortAttrsParams } from "../plugins/sortAttrs.js";
import type { Visitor } from "./visitor.js";
import type { XastRoot } from "./xast.js";

export type DefaultPlugins = {
	cleanupAttrs: CleanupAttrsParams;
	cleanupEnableBackground: null;
	cleanupIds: CleanupIdsParams;
	cleanupNumericValues: CleanupNumericValuesParams;
	collapseGroups: null;
	convertColors: ConvertColorsParams;
	convertEllipseToCircle: null;
	convertPathData: ConvertPathDataParams;
	convertShapeToPath: ConvertShapeToPathParams;
	convertTransform: ConvertTransformParams;
	mergeStyles: null;
	inlineStyles: InlineStylesParams;
	mergePaths: MergePathsParams;
	minifyStyles: MinifyStylesParams;
	moveElemsAttrsToGroup: null;
	moveGroupAttrsToElems: null;
	removeComments: RemoveCommentsParams;
	removeDeprecatedAttrs: RemoveDeprecatedAttrsParams;
	removeDesc: RemoveDescParams;
	removeDoctype: null;
	removeEditorsNSData: RemoveEditorsNSDataParams;
	removeEmptyAttrs: null;
	removeEmptyContainers: null;
	removeEmptyText: RemoveEmptyTextParams;
	removeHiddenElems: RemoveHiddenElemsParams;
	removeMetadata: null;
	removeNonInheritableGroupAttrs: null;
	removeUnknownsAndDefaults: RemoveUnknownsAndDefaultsParams;
	removeUnusedNS: null;
	removeUselessDefs: null;
	removeUselessStrokeAndFill: RemoveUselessStrokeAndFillParams;
	removeXMLProcInst: null;
	sortAttrs: SortAttrsParams;
	sortDefsChildren: null;
};

export type PluginInfo = {
	path?: string;
	multipassCount: number;
};

export type Plugin<P = null> = (
	root: XastRoot,
	params: P,
	info: PluginInfo,
) => Visitor | null | undefined;

export type PresetDefaultOverrides = {
	[Name in keyof DefaultPlugins]?: DefaultPlugins[Name] | false;
};

export type BuiltinsWithOptionalParams = DefaultPlugins & {
	"preset-default": {
		floatPrecision?: number;
		/**
		 * All default plugins can be customized or disabled here
		 * for example
		 * {
		 *   sortAttrs: { xmlnsOrder: "alphabetical" },
		 *   cleanupAttrs: false,
		 * }
		 */
		overrides?: PresetDefaultOverrides;
	};
	cleanupListOfValues: CleanupListOfValuesParams;
	convertOneStopGradients: null;
	convertStyleToAttrs: ConvertStyleToAttrsParams;
	prefixIds: PrefixIdsParams;
	removeDimensions: null;
	removeOffCanvasPaths: null;
	removeRasterImages: null;
	removeScripts: null;
	removeStyleElement: null;
	removeTitle: null;
	removeViewBox: null;
	removeXlink: RemoveXlinkParams;
	removeXMLNS: null;
	reusePaths: null;
};

export type BuiltinsWithRequiredParams = {
	addAttributesToSVGElement: AddAttributesToSVGElementParams;
	addClassesToSVGElement: AddClassesToSVGElementParams;
	removeAttributesBySelector: any;
	removeAttrs: RemoveAttrsParams;
	removeElementsByAttr: RemoveElementsByAttrParams;
};

export type PluginsParams = BuiltinsWithOptionalParams &
	BuiltinsWithRequiredParams;

export type CustomPlugin<T = any> = {
	name: string;
	fn: Plugin<T>;
	params?: T;
};

export type PluginConfig =
	| keyof BuiltinsWithOptionalParams
	| {
			[Name in keyof BuiltinsWithOptionalParams]: {
				name: Name;
				params?: BuiltinsWithOptionalParams[Name];
			};
	  }[keyof BuiltinsWithOptionalParams]
	| {
			[Name in keyof BuiltinsWithRequiredParams]: {
				name: Name;
				params: BuiltinsWithRequiredParams[Name];
			};
	  }[keyof BuiltinsWithRequiredParams]
	| CustomPlugin;

export type BuiltinPlugin<Name extends string, Params> = {
	/** Name of the plugin, also known as the plugin ID. */
	name: Name;
	description?: string;
	fn: Plugin<Params>;
};

type PresetProperties<IsPreset extends boolean> = {
	name: IsPreset extends true ? `preset-${string}` : string;

	/** If the plugin is itself a preset that invokes other plugins. */
	isPreset: IsPreset extends true ? true : undefined;

	/**
	 * If {@link #isPreset} is true, an array of the plugins in the preset
	 * in the order that they are invoked.
	 */
	plugins: IsPreset extends true
		? ReadonlyArray<BuiltinPlugin<string, Object>>
		: undefined;
};

export type BuiltinPluginOrPreset<Name extends string, Params> = BuiltinPlugin<
	Name,
	Params
> &
	(PresetProperties<true> | Partial<PresetProperties<false>>);
