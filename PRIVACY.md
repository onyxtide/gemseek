# Privacy

gemseek runs on your computer. It has no server, no account and no analytics. The people who make gemseek receive nothing from it.

## What leaves your computer

| Sent to | What | When |
| --- | --- | --- |
| Google's Gemini API | Your messages, the instructions, and the files and command output that the orchestrator reads | While the orchestrator works |
| DeepSeek's API | The task each worker receives, and the files and command output that it reads | While workers run, and to write a short session title |
| DeepSeek's API | Search queries | When an agent searches the web |
| Websites | A request for the page | When an agent opens a web page |
| Hugging Face | A request for the speech recognition files | Once for each language, when you set up [dictation](docs/dictation.md) |
| Sites and package registries that commands contact | Whatever the command sends | When an agent runs such a command |

Each request to Google or DeepSeek carries your API key for that vendor only, and names gemseek as the calling application.

What the vendors do with that data is set by their terms, not by gemseek:

- **Google.** With an unpaid key, Google may use what you send to improve its products, and people may review it. Do not send confidential or personal data with an unpaid key. With a paid key, Google does not use it that way, but keeps logs for a limited time. See the [Gemini API terms](https://ai.google.dev/gemini-api/terms).
- **DeepSeek.** See DeepSeek's [privacy policy and terms](https://platform.deepseek.com/).

## What gemseek turns off

DeepSeek Harness, which gemseek is built on, can attach the session log and a list of plugins to DeepSeek requests, and can send usage telemetry and feedback. gemseek turns all of that off. [The end-to-end test](test/e2e/run.test.js) fails if the log or the list comes back.

## What stays on your computer

Sessions, settings and any keys you enter in the app are kept in `~/.gemseek`, or in the folder named by `GEMSEEK_HOME`. Delete that folder to delete them.

When you dictate, your computer turns the recording into text itself. The recording is not sent to a vendor and is not kept. The text becomes part of your message when you send it.

## Phone apps

The phone apps show the gemseek app that runs on your own computer. They store the address you enter and the sign-in cookie of that computer. When you dictate, they send the recording to that computer. They contact no other server and include no analytics.
