import assert from "node:assert/strict";
import { test } from "node:test";
import { sourceRange } from "../../src/git/source-range.js";

test("finds the added block containing the original blame line", () => {
	const patch =
		"@@ -1 +1,3 @@\n-old\n+++counter\n+two\n+three\n@@ -7,0 +10 @@\n+last";
	assert.equal(sourceRange(patch, 2), "1-3");
	assert.equal(sourceRange(patch, 10), "10");
	assert.equal(sourceRange(patch, 4), "");
	assert.equal(sourceRange("", 5), "");
});
