// bun bin/svgx.js assets/old.svg -o assets/new.svg

import { program } from "commander";
import configure from "../src/cli.js";

configure(program);

program.parseAsync(Bun.argv).catch((error) => {
	Bun.stderr.write(`${Bun.color("red", "ansi")}${error.stack}\u001b[0m\n`);
	process.exit(1);
});
