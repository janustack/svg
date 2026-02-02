import type { XastNode } from "./types/xast.js";
import { visit } from "./utils/visit.js";

/**
 * Plugins engine.
 *
 * @module plugins
 *
 * @param ast Input AST.
 * @param info Extra information.
 * @param plugins Plugins property from config.
 */
export function invokePlugins(
	ast: XastNode,
	info: any,
	plugins: ReadonlyArray<any>,
	overrides: any,
	globalOverrides: any,
): void {
	for (const plugin of plugins) {
		const override = overrides?.[plugin.name];
		if (override === false) {
			continue;
		}
		const params = { ...plugin.params, ...globalOverrides, ...override };

		const visitor = plugin.fn(ast, params, info);
		if (visitor != null) {
			visit(ast, visitor);
		}
	}
}

export const createPreset = <T extends `preset-${string}`>({
	name,
	plugins,
}: {
	name: T;
	plugins: ReadonlyArray<BuiltinPlugin<string, any>>;
}): BuiltinPluginOrPreset<T, any> => {
	return {
		name,
		isPreset: true,
		plugins: Object.freeze(plugins),
		fn: (ast, params, info) => {
			const { floatPrecision, overrides } = params;
			const globalOverrides = {};
			if (floatPrecision != null) {
				globalOverrides.floatPrecision = floatPrecision;
			}
			if (overrides) {
				const pluginNames = plugins.map(({ name }) => name);
				for (const pluginName of Object.keys(overrides)) {
					if (!pluginNames.includes(pluginName)) {
						console.warn(
							`You are trying to configure ${pluginName} which is not part of ${name}.\n` +
								`Try to put it before or after, for example\n\n` +
								`plugins: [\n` +
								`  {\n` +
								`    name: '${name}',\n` +
								`  },\n` +
								`  '${pluginName}'\n` +
								`]\n`,
						);
					}
				}
			}
			invokePlugins(ast, info, plugins, overrides, globalOverrides);
		},
	};
};
