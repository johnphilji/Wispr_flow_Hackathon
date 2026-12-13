import { expect, test } from "vitest";
import { authErrorOf } from "../authCopy";

test.each([
  [{ code: "invalid_credentials", status: 400 }, "bad_login"],
  [{ code: "email_not_confirmed", status: 400 }, "not_confirmed"],
  [{ message: "Email not confirmed", status: 400 }, "not_confirmed"],
  [{ code: "user_already_exists", status: 422 }, "exists"],
  [{ code: "weak_password", status: 422 }, "weak"],
  [{ code: "over_email_send_rate_limit", status: 429 }, "too_many"],
  [{ status: 429 }, "too_many"],
  [{ code: "email_address_not_authorized", status: 400 }, "no_email_sent"],
  [{ message: "Error sending confirmation email", status: 500 }, "no_email_sent"],
  [{ code: "signup_disabled", status: 422 }, "closed"],
  [{ name: "AuthRetryableFetchError", status: 0 }, "network"],
  [{ status: 500 }, "unknown"],
])("%o is %s", (error, code) => expect(authErrorOf(error)).toBe(code));
