import { dirname } from "node:path";
import {
	l10n,
	type MessageItem,
	type Terminal,
	type TerminalOptions,
} from "vscode";
import type { Extension } from "./extension.js";
import { getActiveTextEditor } from "./get-active.js";
import { getToolUrl } from "./git/get-tool-url.js";
import { getSourceRange } from "./git/source-range.js";
import { gitShow } from "./gitblame.gitShow.js";
import { infoMessage } from "./message.js";
import { PropertyStore } from "./PropertyStore.js";
import {
	normalizeCommitInfoTokens,
	parseTokens,
} from "./string-stuff/text-decorator.js";

type ActionableMessageItem = MessageItem & {
	action: () => void;
};

export async function quickInfo(
	extension: Pick<Extension, "commit" | "view"> | undefined,
	executeCommand: (command: string, url: URL) => Thenable<void>,
	createTerminal: (
		options: TerminalOptions,
	) => Pick<Terminal, "show" | "sendText">,
): Promise<void> {
	if (extension === undefined) {
		return;
	}
	const lineAware = await extension.commit(true);

	if (!lineAware?.commit.isCommitted()) {
		extension.view.clear();
		return;
	}

	const actions: ActionableMessageItem[] = [
		{
			title: l10n.t({ message: "Terminal", comment: "Quick info button" }),
			action: () => gitShow(extension, createTerminal),
		},
	];

	const toolUrl = await getToolUrl(lineAware);
	if (toolUrl) {
		actions.unshift({
			title: l10n.t({ message: "Online", comment: "Quick info button" }),
			action: () => executeCommand("vscode.open", toolUrl),
		});
	}

	const editor = getActiveTextEditor();
	await extension.view.set(lineAware.commit, editor);
	const format = PropertyStore.get("infoMessageFormat");
	const tokens = normalizeCommitInfoTokens(lineAware.commit);
	const range =
		editor && format.includes("file.line.range")
			? await getSourceRange(lineAware, dirname(editor.document.fileName))
			: "";
	const selected = await infoMessage(
		parseTokens(format, { ...tokens, "file.line.range": range }),
		actions,
	);

	selected?.action();
}
