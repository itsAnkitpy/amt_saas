import assert from "node:assert/strict";
import { createRequire } from "node:module";
import test from "node:test";

const require = createRequire(import.meta.url);
const { handleApiError, forbidden, badRequest } =
    require("./api-error.ts") as typeof import("./api-error");
const { redirect } = require("next/navigation") as typeof import("next/navigation");

/**
 * Capture what Next actually throws, rather than hand-build a digest string.
 * A hand-built error proves the test matches itself, not the framework.
 */
function caughtRedirectError(destination: string): unknown {
    try {
        redirect(destination);
    } catch (error) {
        return error;
    }
    throw new Error("redirect() did not throw");
}

test("handleApiError maps a real Next redirect to 403, not 500", async () => {
    const res = handleApiError(caughtRedirectError("/dashboard"));

    assert.equal(res.status, 403);
    assert.deepEqual(await res.json(), {
        error: "Access denied",
        code: "FORBIDDEN",
    });
});

test("handleApiError keeps the status and message of an ApiError", async () => {
    const res = handleApiError(forbidden("You need MANAGER role or higher to manage assets"));

    assert.equal(res.status, 403);
    assert.deepEqual(await res.json(), {
        error: "You need MANAGER role or higher to manage assets",
        code: "FORBIDDEN",
    });

    const bad = handleApiError(badRequest("bad input"));
    assert.equal(bad.status, 400);
});

test("handleApiError still answers 500 for an error it does not recognise", async () => {
    const res = handleApiError(new Error("database is on fire"));

    assert.equal(res.status, 500);
    assert.equal((await res.json()).code, "INTERNAL_ERROR");
});
