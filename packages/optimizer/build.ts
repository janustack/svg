import { dts } from "bun-plugin-dtsx";

const footerMessage = "// Built with love by ACY in Florida";

const baseConfig = {
	footer: footerMessage,
	minify: true,
	outdir: "dist",
};

await Bun.build({
	...baseConfig,
	entrypoints: ["src/bun.ts"],
	target: "bun",
});

await Bun.build({
	...baseConfig,
	entrypoints: ["src/browser.ts"],
	target: "browser",
});
