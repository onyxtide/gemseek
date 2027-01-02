<p align="center"><img src="brand/icon-desktop.svg" width="128" alt=""></p>

# gemseek

A Gemini model plans, delegates and checks. A swarm of DeepSeek workers writes the code. gemseek is an open-source harness for that pair, with a command line, a browser app, desktop apps for Windows, Mac and Linux, and companion apps for Android and iOS.

It is built on [DeepSeek Harness](https://github.com/deepseek-ai/deepseek-harness). It is an independent project, not affiliated with or endorsed by Google or DeepSeek.

> **Early version.** The tests run both roles end to end against local stand-ins for the two APIs. Try it on a project that is under version control.

## Why this pair

Planning and checking need judgement but few tokens. Writing code takes many. So the stronger model decides, and workers that cost about a tenth as much per token do the volume, several at once.

Others have shipped real projects this way:

- **[Blood](https://blood-lang.org)**, a programming language by Anomaly. Its developer dax [wrote](https://x.com/thdxr/status/2139077027718181060) that "the majority of blood was done using gemini + deepseek" and that the two models still do its maintenance and development.
- **[BloodHouse](https://github.com/sdairs/bloodhouse)**, a ClickHouse-compatible database written in Blood. Gemini orchestrated and DeepSeek coded, as its author [describes](https://clickhouse.com/blog/a-database-written-in-blood).

Neither project used gemseek or is connected to it.

## Start

You need [Node.js](https://nodejs.org) 24.22.3 or later in version 24, or 26.13.1 or later, and two API keys:

- A Gemini key from [Google AI Studio](https://aistudio.google.com/apikey). The default model, `gemini-4-neon`, has no free tier.
- A DeepSeek key from the [DeepSeek platform](https://platform.deepseek.com/api_keys).

```sh
git clone https://github.com/onyxtide/gemseek.git
cd gemseek
npm ci
npm link --workspace gemseek

export GEMINI_API_KEY=...
export DEEPSEEK_API_KEY=...

gemseek doctor                         # check the setup
cd ~/my-project
gemseek run "fix the failing tests"    # one task in the terminal
gemseek web                            # the app, in your browser
```

`gemseek --help` lists every option. The ones to know:

| Option | Default | What it does |
| --- | --- | --- |
| `--workers` | 8 | Most workers running at once |
| `--budget` | $5 | Stops new model requests at this estimated spend, counted from start |
| `--permission` | `workspace` | `read-only`, `workspace` or `full` |
| `--orchestrator`, `--worker` | `gemini-4-neon`, `deepseek-flash` | The two models |

## Apps

| App | What it is | Get it |
| --- | --- | --- |
| Windows, Mac, Linux | The whole harness in a window | [Download](https://github.com/onyxtide/gemseek/releases/latest) or [build it](apps/desktop/README.md) |
| Android, iOS | A companion for the gemseek that runs on your computer | [Download for Android](https://github.com/onyxtide/gemseek/releases/latest), [build for iOS](apps/ios/README.md), [how to connect](docs/phone.md) |

The apps are not signed yet, so each system warns you before it opens one. [How to open them](apps/desktop/README.md#unsigned-builds).

You can [dictate messages](docs/dictation.md) in 75 languages. Your computer recognizes the speech itself.

You can also [add a remote Linux computer](docs/computer.md) for the agents, on your own Cloudflare account.

## Your Google account is safe from this

gemseek uses a **Gemini API key** and nothing else. It does not sign in with Antigravity, Gemini CLI or a Google AI subscription.

That is deliberate. [Antigravity's terms](https://antigravity.google/terms) prohibit using its sign-in inside other software, and people [have reported](https://github.com/pingdotgg/t3code/issues/40713) [suspended accounts](https://github.com/pingdotgg/t3code/issues/41536) after doing so. gemseek refuses those routes [in code](packages/gemseek/plugins/route-policy.js), even if someone adds one in the settings.

Google's [Gemini API terms](https://ai.google.dev/gemini-api/terms) still apply to you. Two that people miss:

- You must be 18 or older, and in a [supported region](https://ai.google.dev/gemini-api/docs/available-regions).
- If you offer an app to people in the EEA, Switzerland or the UK, it must use a paid Gemini plan.

## How it works

gemseek is a small layer of configuration and plugins on the published `@deepseek-ai/dsh` package. It copies no upstream code. [docs/architecture.md](docs/architecture.md) explains the parts.

## Legal

- [License](LICENSE): Apache-2.0
- [Notice](NOTICE) and [third-party notices](THIRD_PARTY_NOTICES.md)
- [Privacy](PRIVACY.md): no account, no analytics, and what each vendor receives
- [Trademarks](TRADEMARKS.md)
- [Security](SECURITY.md): read this before you run agents on your computer

Model output can be wrong, or can resemble existing code. Review it before you use it. gemseek comes with no warranty.
