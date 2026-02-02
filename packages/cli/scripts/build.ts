await Bun.build({
	entrypoints: ["./bin/svgx.ts"],
	compile: {
		outfile: "./bin/svgx",
	},
	sourcemap: "linked",
});
