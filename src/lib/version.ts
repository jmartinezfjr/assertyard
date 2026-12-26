import pkg from "../../package.json" with { type: "json" };

/** The version of this delivery. It changes only in package.json. */
export const VERSION = pkg.version;
