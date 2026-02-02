/**
 * Rounds numbers in array.
 */
export function roundArray(numbers: readonly number[]): number[] {
	return numbers.map(Math.round);
}

/**
 * Does the same as {@link Number.toFixed} but without casting
 * the return value to a string.
 *
 * @param num - The number to round.
 * @param perceision - The number of decimal places to preserve. If negative, it rounds to tens, hundreds, etc.
 * @returns The rounded number.
 *
 * @example
 * ```ts
 * // Round to 2 decimal places
 * roundTo(10.5678, 2); // Returns 10.57
 * // Round to nearest ten (negative precision)
 * roundTo(1235, -1); // Returns 1240
 * ```
 */
export function roundTo(number: number, precision: number): number {
	const power = 10 ** precision;
	return Math.round(number * power) / power;
}

export function dot(
	v1: readonly [number, number],
	v2: readonly [number, number],
): number {
	return v1[0] * v2[0] + v1[1] * v2[1];
}

export function cross(
	origin: readonly [number, number],
	a: readonly [number, number],
	b: readonly [number, number],
): number {
	return (
		(a[0] - origin[0]) * (b[1] - origin[1]) -
		(a[1] - origin[1]) * (b[0] - origin[0])
	);
}

export function negate(v: readonly [number, number]): [number, number] {
	return [-v[0], -v[1]];
}

export function orth(
	v: readonly [number, number],
	from: readonly [number, number],
): [number, number] {
	const o: [number, number] = [-v[1], v[0]];
	return dot(o, negate(from)) < 0 ? negate(o) : o;
}

export function sub(
	a: readonly [number, number],
	b: readonly [number, number],
): [number, number] {
	return [a[0] - b[0], a[1] - b[1]];
}

/**
 * Remove floating-point numbers leading zero.
 * @example
 * 0.5 → .5
 * -0.5 → -.5
 */
export function removeLeadingZero(number: number): string {
	const string = number.toString();

	if (0 < number && number < 1 && string.startsWith("0")) {
		return string.slice(1);
	}

	if (-1 < number && number < 0 && string[1] === "0") {
		return string[0] + string.slice(2);
	}

	return string;
}
