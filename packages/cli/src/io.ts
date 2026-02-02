import fs from "node:fs";
import path from "node:path";
import { optimize } from "@janustack/svg-optimizer";
import { SVGOParserError } from "../../optimizer/src/error.js";
import { encodeSVGDataURI } from "../../optimizer/src/utils/data-uri.js";
import { printProfitInfo } from "./utils.js";

/**
 * Check for errors, if it's a dir optimize the dir.
 */
function checkOptimizeFileError(
	config: any,
	input: string,
	output: string,
	error: Error & { code: string; path: string },
): Promise<void> {
	if (error.code === "EISDIR") {
		return optimizeDirectory(config, input, output);
	} else if (error.code === "ENOENT") {
		return Promise.reject(
			new Error(`Error: no such file or directory '${error.path}'.`),
		);
	}
	return Promise.reject(error);
}

/**
 * Check for saving file error. If the output is a dir, then write file there.
 */
function checkWriteFileError(
	input: string,
	output: string,
	data: string,
	error: Error & { code: string },
): Promise<number> {
	if (error.code === "EISDIR" && input) {
		return Bun.write(path.resolve(output, path.basename(input)), data);
	} else {
		return Promise.reject(error);
	}
}

/**
 * Get SVG files descriptions.
 */
function collectSVGFiles(
	config: any,
	inputDir: string,
	fileNames: ReadonlyArray<string>,
	outputDir: string,
): any[] {
	const filesInThisFolder = fileNames
		.filter(
			(name) =>
				name.slice(-4).toLowerCase() === ".svg" &&
				!config.exclude.some((regExclude: RegExp) => regExclude.test(name)),
		)
		.map((name) => ({
			inputPath: path.resolve(inputDir, name),
			outputPath: path.resolve(outputDir, name),
		}));

	if (!config.recursive) {
		return filesInThisFolder;
	}

	return filesInThisFolder.concat(
		fileNames
			.filter((name) => isDirectory(path.resolve(inputDir, name)))
			.map((subFolderName) => {
				const subFolderPath = path.resolve(inputDir, subFolderName);
				const subFolderFiles = fs.readdirSync(subFolderPath);
				const subFolderOutput = path.resolve(outputDir, subFolderName);
				return collectSVGFiles(
					config,
					subFolderPath,
					subFolderFiles,
					subFolderOutput,
				);
			})
			.reduce((a, b) => a.concat(b), []),
	);
}

/**
 * Synchronously check if path is a directory. Tolerant to errors like ENOENT.
 */
export function isDirectory(path: string): boolean {
	try {
		return fs.lstatSync(path).isDirectory();
	} catch {
		return path.endsWith(path.sep);
	}
}

/**
 * Optimize SVG files in a directory.
 *
 * @param config options
 */
export async function optimizeDirectory(
	config: any,
	inputDir: string,
	outputDir: string,
): Promise<any> {
	if (!config.quiet) {
		Bun.stdout.write(`Processing directory '${inputDir}':\n`);
	}
	return fs.promises
		.readdir(inputDir)
		.then((files) => processDirectory(config, inputDir, files, outputDir));
}

/**
 * Read SVG file and pass to processing.
 */
export async function optimizeFile(
	config: any,
	inputFile: string,
	outputFile: string,
) {
	try {
		const data = await Bun.file(inputFile).text();
		return processSVGData(
			config,
			{ path: inputFile },
			data,
			outputFile,
			inputFile,
		);
	} catch (error) {
		return checkOptimizeFileError(config, inputFile, outputFile, error);
	}
}
/**
 * Process given files, take only SVG.
 */
function processDirectory(
	config: any,
	inputDir: string,
	fileNames: ReadonlyArray<string>,
	outputDir: string,
): Promise<any> {
	// take only *.svg files, recursively if necessary
	const svgFiles = collectSVGFiles(config, inputDir, fileNames, outputDir);

	return svgFiles.length
		? Promise.all(
				svgFiles.map((file) =>
					optimizeFile(config, file.inputPath, file.outputPath),
				),
			)
		: Promise.reject(
				new Error(`No SVG files have been found in '${inputDir}' directory.`),
			);
}

/**
 * Optimize SVG data.
 *
 * @param data SVG content to optimize
 * @param output where to write optimized file
 * @param input input file name (being used if output is a directory)
 */
export async function processSVGData(
	config: any,
	info: { path: string } | null,
	data: string,
	output: string,
	input?: any,
): Promise<any> {
	const startTime = performance.now();
	const prevFileSize = Buffer.byteLength(data, "utf8");

	let result;
	try {
		result = optimize(data, { ...config, ...info });
	} catch (error) {
		if (error instanceof SVGOParserError) {
			Bun.stderr.write(
				`${Bun.color("red", "ansi")}${error.toString()}\u001b[0m\n\n`,
			);
			process.exit(1);
		} else {
			throw error;
		}
	}
	if (config.datauri) {
		result.data = encodeSVGDataURI(result.data, config.datauri);
	}
	const resultFileSize = Buffer.byteLength(result.data, "utf8");
	const time = Math.round(performance.now() - startTime);

	return writeOutput(input, output, result.data).then(
		() => {
			if (!config.quiet && output !== "-") {
				if (input) {
					Bun.stdout.write(`${path.basename(input)}:\n`);
				}
				Bun.stdout.write(`Done in ${time} ms!\n`);
				printProfitInfo(prevFileSize, resultFileSize);
			}
		},
		(error) =>
			Promise.reject(
				new Error(
					error.code === "ENOTDIR"
						? `Error: output '${output}' is not a directory.`
						: error,
				),
			),
	);
}

/**
 * Write result of an optimization.
 *
 * @param output output file name. '-' for stdout
 * @param data data to write
 */
export async function writeOutput(
	input: string,
	output: string,
	data: string,
): Promise<void> {
	if (output === "-") {
		await Bun.stdout.write(data);
		return;
	}

	await fs.promises.mkdir(path.dirname(output), { recursive: true });

	try {
		await Bun.write(output, data);
	} catch (error: unknown) {
		checkWriteFileError(input, output, data, error);
	}
}
