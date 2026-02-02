import path from "node:path";
import { loadConfig } from "@janustack/svg-optimizer";
import type { Command } from "commander";
import { builtinPlugins } from "../../optimizer/src/builtin.js";
import { decodeSVGDataURI } from "../../optimizer/src/utils/data-uri.js";
import pkg from "../package.json";
import {
	isDirectory,
	optimizeDirectory,
	optimizeFile,
	processSVGData,
} from "./io.js";

export default function configure(program: Command) {
	program
		.name(pkg.name)
		.description(pkg.description)
		.version(pkg.version, "-v, --version")
		.argument("[INPUT...]", "Alias to --input")
		.option("-i, --input <INPUT...>", 'Input files, "-" for STDIN')
		.option("-s, --string <STRING>", "Input SVG data string")
		.option(
			"-f, --folder <FOLDER>",
			"Input folder, optimize and rewrite all *.svg files",
		)
		.option(
			"-o, --output <OUTPUT...>",
			'Output file or folder (by default the same as the input), "-" for STDOUT',
		)
		.option(
			"-p, --precision <INTEGER>",
			"Set number of digits in the fractional part, overrides plugins params",
		)
		.option(
			"--config <CONFIG>",
			"Custom config file, only .js, .mjs, and .cjs is supported",
		)
		.option(
			"--datauri <FORMAT>",
			"Output as Data URI string (base64), percent-encoded (uri) or unencoded (raw)",
		)
		.option(
			"--multipass",
			"Pass over SVGs multiple times to ensure all optimizations are applied",
		)
		.option("--pretty", "Make SVG pretty printed")
		.option("--indent <INTEGER>", "Indent number when pretty printing SVGs")
		.option(
			"--eol <EOL>",
			"Line break to use when outputting SVG: lf, crlf. If unspecified, uses platform default.",
		)
		.option("--final-newline", "Ensure SVG ends with a line break")
		.option(
			"-r, --recursive",
			"Use with '--folder'. Optimizes *.svg files in folders recursively.",
		)
		.option(
			"--exclude <PATTERN...>",
			"Use with '--folder'. Exclude files matching regular expression pattern.",
		)
		.option(
			"-q, --quiet",
			"Only output error messages, not regular status messages",
		)
		.option("--show-plugins", "Show available plugins and exit")
		// used by picocolors internally
		.option("--no-color", "Output plain text without color")
		.action(action);
}

async function action(
	args: ReadonlyArray<string>,
	opts: any,
	command: Command,
) {
	const input = opts.input || args;
	let output = opts.output;
	let config: any = {};

	if (opts.datauri != null) {
		if (
			opts.datauri !== "base64" &&
			opts.datauri !== "uri" &&
			opts.datauri !== "raw"
		) {
			Bun.stderr.write(
				"error: option '--datauri' must have one of the following values: 'base64', 'uri' or 'raw'",
			);
			process.exit(1);
		}
	}

	if (opts.indent != null) {
		const number = Number.parseInt(opts.indent, 10);
		if (Number.isNaN(number)) {
			Bun.stderr.write(
				"error: option '--indent' argument must be an integer number",
			);
			process.exit(1);
		} else {
			opts.indent = number;
		}
	}

	if (opts.eol != null && opts.eol !== "lf" && opts.eol !== "crlf") {
		Bun.stderr.write(
			"error: option '--eol' must have one of the following values: 'lf' or 'crlf'",
		);
		process.exit(1);
	}

	// --show-plugins
	if (opts.showPlugins) {
		showAvailablePlugins();
		return;
	}

	// w/o anything
	if (
		(input.length === 0 || input[0] === "-") &&
		!opts.string &&
		!opts.stdin &&
		!opts.folder &&
		process.stdin.isTTY
	) {
		return command.help();
	}

	// --config
	const loadedConfig = await loadConfig(opts.config);
	if (loadedConfig != null) {
		config = loadedConfig;
	}

	// --quiet
	if (opts.quiet) {
		config.quiet = opts.quiet;
	}

	// --recursive
	if (opts.recursive) {
		config.recursive = opts.recursive;
	}

	// --exclude
	config.exclude = opts.exclude
		? opts.exclude.map((pattern: string) => RegExp(pattern))
		: [];

	// --precision
	if (opts.precision != null) {
		const number = Number.parseInt(opts.precision, 10);
		if (Number.isNaN(number)) {
			Bun.stderr.write(
				"error: option '-p, --precision' argument must be an integer number",
			);
			process.exit(1);
		} else {
			config.floatPrecision = Math.min(Math.max(0, number), 20);
		}
	}

	// --multipass
	if (opts.multipass) {
		config.multipass = true;
	}

	// --pretty
	if (opts.pretty) {
		config.js2svg = config.js2svg || {};
		config.js2svg.pretty = true;
		if (opts.indent != null) {
			config.js2svg.indent = opts.indent;
		}
	}

	// --eol
	if (opts.eol) {
		config.js2svg = config.js2svg || {};
		config.js2svg.eol = opts.eol;
	}

	// --final-newline
	if (opts.finalNewline) {
		config.js2svg = config.js2svg || {};
		config.js2svg.finalNewline = true;
	}

	// --output
	if (output) {
		if (input.length && input[0] !== "-") {
			if (output.length === 1 && isDirectory(output[0])) {
				const dir = output[0];
				for (let i = 0; i < input.length; i++) {
					output[i] = isDirectory(input[i])
						? input[i]
						: path.resolve(dir, path.basename(input[i]));
				}
			} else if (output.length < input.length) {
				output = output.concat(input.slice(output.length));
			}
		}
	} else if (input.length) {
		output = input;
	} else if (opts.string) {
		output = "-";
	}

	if (opts.datauri) {
		config.datauri = opts.datauri;
	}

	// --folder
	if (opts.folder) {
		const outputFolder = output?.[0] || opts.folder;
		await optimizeDirectory(config, opts.folder, outputFolder);
	}

	// --input
	if (input.length !== 0) {
		// STDIN
		if (input[0] === "-") {
			return new Promise((resolve, reject) => {
				let data = "";
				const file = output[0];

				process.stdin
					.on("data", (chunk) => (data += chunk))
					.once("end", () =>
						processSVGData(config, null, data, file).then(resolve, reject),
					);
			});
			// file
		} else {
			await Promise.all(
				input.map((file: string, n: number) =>
					optimizeFile(config, file, output[n]),
				),
			);
		}

		// --string
	} else if (opts.string) {
		const data = decodeSVGDataURI(opts.string);

		return processSVGData(config, null, data, output[0]);
	}
}

/**
 * Show list of available plugins with short description with the presets it belongs to.
 */
function showAvailablePlugins() {
	const pluginToPresetsMap = new Map();

	for (const plugin of builtinPlugins) {
		if (plugin.isPreset) {
			for (const presetPlugins of plugin.plugins) {
				if (!pluginToPresetsMap.has(presetPlugins.name)) {
					pluginToPresetsMap.set(presetPlugins.name, [plugin.name]);
				} else {
					pluginToPresetsMap.get(presetPlugins.name).push(plugin.name);
				}
			}
		}
	}
	const list = builtinPlugins
		.map((plugin) => {
			const name = plugin.name;
			let description = plugin.description || "";
			const presetsForThisPlugin = pluginToPresetsMap.get(name) || [];
			if (presetsForThisPlugin && presetsForThisPlugin.length > 0) {
				description += ` (${presetsForThisPlugin.join(", ")})`;
			}
			return ` [ ${Bun.color("green", "ansi")}${name}\u001b[0m ] ${description}`;
		})
		.join("\n");
	Bun.stdout.write(`Currently·available·plugins:\n${list}\n`);
}
