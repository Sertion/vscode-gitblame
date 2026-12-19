import { patchCoordinates } from "@mattbusel/throng-review/coordinates";
import { execute } from "./command/execute.js";
import { getGitCommand } from "./command/git-command.js";
import type { LineAttachedCommit } from "./LineAttachedCommit.js";

export function sourceRange(patch: string, line: number): string {
	let start = 0;
	let end = 0;
	for (const row of patchCoordinates(patch)) {
		if (row.type !== "added") continue;
		if (row.newLine !== end + 1 || !start) {
			if (end >= line) break;
			start = row.newLine;
		}
		end = row.newLine;
	}
	if (!start || line < start || line > end) return "";
	return start === end ? String(start) : String(start) + "-" + end;
}

export async function getSourceRange(
	info: LineAttachedCommit,
	cwd: string,
): Promise<string> {
	if (!/^(?:[a-f0-9]{40}|[a-f0-9]{64})$/i.test(info.commit.hash)) return "";
	try {
		const patch = await execute(
			getGitCommand(),
			[
				"--no-lazy-fetch",
				"show",
				"--format=",
				"--no-ext-diff",
				"--no-textconv",
				"--no-color",
				"--no-renames",
				"-U0",
				info.commit.hash,
				"--",
				":(top,literal)" + info.filename,
			],
			{ cwd, timeout: 3000, maxBuffer: 1024 * 1024 },
		);
		return sourceRange(patch, info.line.source);
	} catch {
		return "";
	}
}
