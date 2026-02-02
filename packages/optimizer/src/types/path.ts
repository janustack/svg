export type PathDataCommand =
	| "M"
	| "m"
	| "Z"
	| "z"
	| "L"
	| "l"
	| "H"
	| "h"
	| "V"
	| "v"
	| "C"
	| "c"
	| "S"
	| "s"
	| "Q"
	| "q"
	| "T"
	| "t"
	| "A"
	| "a";

export type PathDataItem = {
	args: number[];
	command: PathDataCommand;
};
