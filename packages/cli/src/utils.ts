/**
 * Write optimizing stats in a human-readable format.
 *
 * @param inputBytes size before optimization.
 * @param outputBytes size after optimization.
 */
export function printProfitInfo(inputBytes: number, outputBytes: number): void {
	const profitPercent = 100 - (outputBytes * 100) / inputBytes;

	const colorize = (color: "red" | "green") => (value: string) =>
		`${Bun.color(color, "ansi")}${value}\u001b[0m`;

	const indicator: [string, (value: string) => string] =
		profitPercent < 0 ? ["+", colorize("red")] : ["-", colorize("green")];

	const inKiB = Math.round((inputBytes / 1024) * 1000) / 1000;
	const outKiB = Math.round((outputBytes / 1024) * 1000) / 1000;
	const percent = Math.abs(Math.round(profitPercent * 10) / 10);

	Bun.stdout.write(
		`${inKiB} KiB ${indicator[0]} ${indicator[1](`${percent}%`)} = ${outKiB} KiB\n`,
	);
}
