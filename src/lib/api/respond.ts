import { NextResponse } from "next/server";

/** Every route answers { ok: true, ... } or
 *  { ok: false, error: { code, message } } — build spec §6. */

export type ApiError =
  | "unauthorised"
  | "forbidden"
  | "not_found"
  | "ended"
  | "locked"
  | "full"
  | "removed"
  | "name_taken"
  | "no_control"
  | "muted"
  | "rate_limited"
  | "bad_request"
  | "server_error";

const STATUS: Record<ApiError, number> = {
  unauthorised: 401,
  forbidden: 403,
  not_found: 404,
  ended: 410,
  locked: 403,
  full: 409,
  removed: 403,
  name_taken: 409,
  no_control: 403,
  muted: 403,
  rate_limited: 429,
  bad_request: 400,
  server_error: 500,
};

export function ok<T extends object>(body: T = {} as T) {
  return NextResponse.json({ ok: true, ...body });
}

export function fail(code: ApiError, message: string) {
  return NextResponse.json(
    { ok: false, error: { code, message } },
    { status: STATUS[code] },
  );
}
