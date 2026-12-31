# Automatio

Ask an AI agent about the text you select. The agent of [Automatio](https://automatio.ai) searches the web, reads pages and comes back with an answer that names its sources. Use it to check a claim, explain a term or an error message, or look up a company or a product.

## How to use it

1. Make an API key on the [API Keys page](https://automatio.ai/integrations?tab=api-keys) with "Agent runs" on and the tools `web_search` and `web_read_url` allowed. Paste it into the extension's settings.
2. Select text and click the Automatio icon.
3. PopClip shows its spinner while the agent works, usually for half a minute to two minutes. Click the spinner to cancel waiting.
4. The answer is copied, or pasted if you choose so in the settings. Hold Shift while you click to copy it whatever is set.

The **Instruction** setting says what the agent does with the text. The default is to look it up and explain it in a few sentences with sources. Change it to "Translate this to German" or "Is this true?" if that is what you need most.

You need an Automatio account. It is free to start, with 1,000 credits and no card. Paid plans start at $18 a month. Every question spends credits.

## What is sent

When you click the icon, the selected text and your instruction go to automatio.ai over HTTPS, and the task with its answer is kept in your Automatio account. Nothing is sent before you click. Privacy: https://automatio.ai/privacy

## Help

support@automatio.ai or [the issues of this repository](https://github.com/automatio-co/automatio-popclip/issues).

## Changelog

- 2026-12-31: Initial release.
