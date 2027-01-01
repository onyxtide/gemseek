# Contributing

Thanks for helping. Open an issue before a large change, so nobody does work that cannot be merged.

```sh
npm ci
npm test            # unit tests, and both surfaces end to end against local stand-ins
npm run check       # licenses, notices and generated artwork
```

The tests need no API key and no network.

Rules that come from outside the project, and that a change must keep:

- **Sign in with API keys only.** Do not add a route that uses Antigravity, Gemini CLI or another Google product login. Google's terms do not allow it in third-party software, and people have lost their accounts.
- **Send nothing to the makers of gemseek.** No analytics, and no telemetry from upstream.
- **Do not copy DeepSeek Harness code into this repository.** Configure it, or write a plugin for it. If something cannot be done that way, propose it upstream.
- **No vendor logos.** Names in plain text are fine. See [TRADEMARKS.md](TRADEMARKS.md).
- **New dependencies need a reviewed license.** `npm run check` tells you.

By contributing you agree that your contribution is licensed under the Apache License 2.0 (section 5 of the [license](LICENSE)).
