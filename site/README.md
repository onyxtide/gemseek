# gemseek.app

The home page: static files in `public/`, with no build step, no analytics and no requests to other sites.

`npm run brand` at the top of the repository writes the stone into the page. To look at the page, serve the folder, for example with `npx serve site/public`.

To deploy it to Cloudflare, run `npx wrangler deploy` in this folder. That needs access to the account that holds the gemseek.app domain.
