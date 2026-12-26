import type { ErrorCode } from "@/contracts";

interface Extra {
  fields?: Record<string, string>;
  headers?: Record<string, string>;
}

/** An expected failure that becomes an HTTP response. */
export class ApiFailure extends Error {
  readonly status: number;
  readonly code: ErrorCode;
  readonly extra: Extra;

  constructor(status: number, code: ErrorCode, message: string, extra: Extra = {}) {
    super(message);
    this.status = status;
    this.code = code;
    this.extra = extra;
  }
}

export const notFound = () => new ApiFailure(404, "not_found", "Product not found");
