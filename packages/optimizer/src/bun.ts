export * from "./browser.js";

import os from "node:os";
import path from "node:path";
import * as svgo from "./browser.js";
import type { Config, Output } from "./types/config.js";

async function importConfig(filePath: string): Promise<Config> {
	try {
		const module = await import(Bun.pathToFileURL(filePath).href);
		const config = module.default;
		if (config == null || typeof config !== "object" || Array.isArray(config)) {
			throw new Error(
				`Config file must have a default export that is a plain object.`,
			);
		}
		return config as Config;
	} catch (error) {
		Bun.stderr.write(
			`Found config file at ${filePath} but failed to load: ${error}\n`,
		);
		throw error;
	}
}

/**
 * If you write a tool on top of svgo you might need a way to load svgo config.
 * You can also specify relative or absolute path and customize current working
 * directory.
 *
 * @type {<T extends string | null>(configFile?: T, cwd?: string) => Promise<T extends string ? import('./svgo.js').Config : import('./svgo.js').Config | null>}
 */
export async function loadConfig(configFile, cwd = process.cwd()) {
	if (configFile != null) {
		if (path.isAbsolute(configFile)) {
			return importConfig(configFile);
		} else {
			return importConfig(path.join(cwd, configFile));
		}
	}
	let dir = cwd;

	while (true) {
		const jsFilePath = path.join(dir, "svgo.config.js");
		if (await Bun.file(jsFilePath).exists()) {
			return importConfig(jsFilePath);
		}

		const tsFilePath = path.join(dir, "svgo.config.ts");
		if (await Bun.file(tsFilePath).exists()) {
			return importConfig(tsFilePath);
		}

		const parent = path.dirname(dir);
		if (dir === parent) {
			return null;
		}
		dir = parent;
	}
}

/**
 * The core of SVGO.
 */
export function optimize(input: string, config: Config = {}): Output {
	if (typeof config !== "object") {
		throw new Error("Config should be an object");
	}

	return svgo.optimize(input, {
		...config,
		js2svg: {
			// platform specific default for end of line
			eol: os.EOL === "\r\n" ? "crlf" : "lf",
			...config.js2svg,
		},
	});
}
