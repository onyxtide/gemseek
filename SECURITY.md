# Security

## Reporting a problem

Report a vulnerability privately through [GitHub security advisories](https://github.com/onyxtide/gemseek/security/advisories/new). Please do not open a public issue for it.

If the problem is in DeepSeek Harness itself, report it to [that project](https://github.com/deepseek-ai/deepseek-harness/security).

## What to know before you run it

gemseek lets language models run commands and change files on your computer.

- **Permission.** The default, `--permission workspace`, limits changes to the folder you chose. In the app, an agent has to ask you before it goes further. `full` removes the sandbox. Use it only in a container or virtual machine that you can throw away.
- **Untrusted content.** A file or web page can hold text that tries to steer an agent. Review changes before you run or publish them.
- **Keys.** Anyone who can use the app can spend on your keys and run commands as you. `gemseek web` listens on this computer only, until you pass `--host`.
- **Remote access.** Put HTTPS in front of it, for example with a private network such as Tailscale. The phone apps refuse unencrypted addresses. Approve a new device only after you compare its pairing code.
- **Spending.** `--budget` stops new requests at an estimate based on list prices. Requests already running finish, so the bill can go past it. Set a limit in each vendor's console as well.
