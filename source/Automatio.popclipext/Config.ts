// #popclip
// name: Automatio
// identifier: ai.automatio.popclip
// icon: icon.svg
// description: Ask an Automatio AI agent about the selected text. It searches the web and answers with sources.
// app: { name: Automatio, link: 'https://automatio.ai' }
// popclipVersion: 6285
// keywords: ai agent research explain look up fact check summarize translate
// entitlements: [network]

import { ask, buildGoal, client, KeyRefused } from "./agent";

const options = [
  {
    identifier: "apikey",
    label: "API Key",
    type: "secret",
    description:
      "Make a key on the [API Keys page](https://automatio.ai/integrations?tab=api-keys) with \"Agent runs\" on. A free account is enough to start. Questions spend its credits.",
  },
  {
    identifier: "instruction",
    label: "Instruction",
    type: "string",
    multiline: true,
    defaultValue: "Look this up on the web and explain it in a few sentences. Name your sources.",
    description: "What the agent does with the selected text.",
  },
  {
    identifier: "output",
    label: "Answer",
    type: "multiple",
    values: ["copy", "append", "replace"],
    valueLabels: ["Copy", "Paste after the text", "Replace the text"],
    defaultValue: "copy",
    description: "Hold Shift while you click to copy the answer whatever is set here.",
  },
] as const;

type AutomatioOptions = InferOptions<typeof options>;

defineExtension<AutomatioOptions>({
  options,
  action: {
    title: "Ask Automatio",
    code: async (input, options) => {
      const key = options.apikey.trim();
      if (!key) throw popclip.settingsRequiredError("No API key is set.");
      const copy = options.output === "copy" || popclip.modifiers.shift;
      let answer: string;
      try {
        answer = await ask(client(key), buildGoal(options.instruction, input.text));
      } catch (error) {
        if (error instanceof KeyRefused) throw popclip.settingsRequiredError(error.message);
        popclip.showText(error instanceof Error ? error.message : String(error));
        return;
      }
      if (copy) await popclip.copyText(answer);
      else await popclip.pasteText(options.output === "append" ? `${input.text}\n\n${answer}` : answer);
    },
  },
});
