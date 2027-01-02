# Add a remote computer

gemseek can give its agents a second computer: a Linux machine in the cloud with its own files, from [Cloudflare Computer](https://github.com/cloudflare/computer) (MIT, © 2026 Cloudflare, Inc.). Agents use it for code you do not want to run on your own machine, for Linux-only tools and for heavy jobs.

It runs on **your** Cloudflare account and Cloudflare bills you for it. gemseek connects to it, and does not deploy it or include its code. The Linux container part is marked experimental by Cloudflare.

## Set it up

1. Deploy Cloudflare's example by following [its README](https://github.com/cloudflare/computer/tree/main/examples/mcp). You need a Cloudflare account that can run containers.
2. Make a random token and save it as the Worker's `MCP_TOKEN` secret:

   ```sh
   openssl rand -hex 32
   npx wrangler secret put MCP_TOKEN
   ```

3. Add two lines to `~/.gemseek/.env`, or set them in your shell:

   ```sh
   GEMSEEK_COMPUTER_URL=https://computer-mcp.<your-subdomain>.workers.dev/mcp
   GEMSEEK_COMPUTER_TOKEN=<the same token>
   ```

4. Start gemseek again, and ask for something like "run the tests on the remote computer".

If gemseek cannot connect, it says so when it starts and works without the computer.

## What to know

- The computer cannot see your files. An agent copies over what a job needs, and that content then sits in your Cloudflare account.
- There is one workspace, shared by every agent and kept between sessions. Use a separate deployment for each project that must stay apart.
- Anyone with the token can use the computer. gemseek sends the token only to the address you set, and refuses an unencrypted one.
- `--budget` counts model use only. It does not count what Cloudflare charges.
