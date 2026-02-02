import { builtinPlugins } from "./builtin.js";
import { parse } from "./parser.js";
import * as _collections from "./plugins/_collections.js";
import { invokePlugins } from "./plugins.js";
import { stringifySvg } from "./stringifier.js";
import type { Config, Output } from "./types/config.js";
import type { BuiltinPluginOrPreset, PluginConfig } from "./types/plugins.js";
import { encodeSVGDataURI } from "./utils/data-uri.js";
import { mapNodesToParents } from "./utils/map-nodes-to-parents.js";
import { querySelector, querySelectorAll } from "./xast.js";

const pluginsMap = new Map();
for (const plugin of builtinPlugins) {
	pluginsMap.set(plugin.name, plugin);
}

function getPlugin(name: string): BuiltinPluginOrPreset<any, any> | undefined {
	if (name === "removeScriptElement") {
		console.warn(
			"Warning: removeScriptElement has been renamed to removeScripts, please update your SVGO config",
		);
		return pluginsMap.get("removeScripts");
	}

	return pluginsMap.get(name);
}

function resolvePluginConfig(
	plugin: PluginConfig | string,
): PluginConfig | null {
	if (typeof plugin === "string") {
		// resolve builtin plugin specified as string
		const builtinPlugin = getPlugin(plugin);
		if (builtinPlugin == null) {
			throw Error(`Unknown builtin plugin "${plugin}" specified.`);
		}
		return {
			name: plugin,
			params: {},
			fn: builtinPlugin.fn,
		};
	}
	if (typeof plugin === "object" && plugin != null) {
		if (plugin.name == null) {
			throw Error(`Plugin name must be specified`);
		}
		// use custom plugin implementation
		// @ts-expect-error Checking for CustomPlugin with the presence of fn
		let fn = plugin.fn;
		if (fn == null) {
			// resolve builtin plugin implementation
			const builtinPlugin = getPlugin(plugin.name);
			if (builtinPlugin == null) {
				throw Error(`Unknown builtin plugin "${plugin.name}" specified.`);
			}
			fn = builtinPlugin.fn;
		}
		return {
			name: plugin.name,
			params: plugin.params,
			fn,
		};
	}
	return null;
}

/**
 * The core of SVGO.
 */
export function optimize(input: string, config: Config = {}): Output {
	if (typeof config !== "object") {
		throw new Error("Config should be an object");
	}

	const maxPassCount = config.multipass ? 10 : 1;
	let prevResultSize = Number.POSITIVE_INFINITY;
	let output = "";
	const info = {};
	if (config.path != null) {
		info.path = config.path;
	}
	for (let i = 0; i < maxPassCount; i += 1) {
		info.multipassCount = i;
		const ast = parse(input, config.path);
		const plugins = config.plugins || ["preset-default"];
		if (!Array.isArray(plugins)) {
			throw Error(
				"malformed config, `plugins` property must be an array.\nSee more info here: https://github.com/svg/svgo#configuration",
			);
		}
		const resolvedPlugins = plugins
			.filter((plugin) => plugin != null)
			.map(resolvePluginConfig);

		if (resolvedPlugins.length < plugins.length) {
			console.warn(
				"Warning: plugins list includes null or undefined elements, these will be ignored.",
			);
		}

		const globalOverrides: Config = {};
		if (config.floatPrecision != null) {
			globalOverrides.floatPrecision = config.floatPrecision;
		}
		invokePlugins(ast, info, resolvedPlugins, null, globalOverrides);
		output = stringifySvg(ast, config.js2svg);
		if (output.length < prevResultSize) {
			input = output;
			prevResultSize = output.length;
		} else {
			break;
		}
	}
	if (config.datauri) {
		output = encodeSVGDataURI(output, config.datauri);
	}
	return {
		data: output,
	};
}

export {
	builtinPlugins,
	mapNodesToParents,
	querySelector,
	querySelectorAll,
	_collections,
};
