# Marvel Admin Vuetify

**v1.0.0** · [简体中文](README.md) · [Marvel-Plus backend](https://github.com/ideal-jun/Marvel-plus) · [Components](docs/components.md) · [Releases](https://github.com/ideal-jun/marvel-admin-vuetify/releases)

Marvel Admin Vuetify is the Vue 3, TypeScript and Vuetify 4 frontend for Marvel-Plus. It loads menus and actions for the signed-in user. Administrators can manage users, departments, roles and files, review audit logs, and track workflow approvals and scheduled tasks.

## Run locally

For a fresh Windows setup, follow the [combined startup guide](https://github.com/ideal-jun/Marvel-plus/blob/v1.0.0/README.md#本地启动). The script starts both applications and passes the public key to Vite.

To connect to a running backend, use Node.js 24.15 or later in the 24.x series and pnpm 11.28.5.

```sh
git clone --branch v1.0.0 https://github.com/ideal-jun/marvel-admin-vuetify.git
cd marvel-admin-vuetify
pnpm install --frozen-lockfile
```

Create `.env.test.local` in the repository root. Replace the placeholder with the backend's `MARVEL_API_PUBLIC_KEY`. All `VITE_` variables are visible to the browser. Keep private keys and credentials on the server.

```dotenv
VITE_SERVICE_BASE_URL=http://127.0.0.1:8080
VITE_MARVEL_PUBLIC_KEY=<Base64 public key>
```

```sh
curl -fsS http://127.0.0.1:8080/auth/code
pnpm dev
```

Check for business code 200, then sign in at [the local site](http://127.0.0.1:9527) with your test account and the image verification code. Restart Vite after changing the environment.

## Add a page

```sh
pnpm gen:page sales/order Order --dry-run
pnpm gen:page catalog/category Category --template tree --dry-run
pnpm gen:page inventory/asset Asset --template split --dry-run
pnpm gen:page --from examples/management/order.json --dry-run
```

Remove `--dry-run` to write the Vue file and refresh the registry. Match fields, endpoints and permissions to your service. Register the component path, for example `sales/order/index`, in the backend menu. Commit the page and [generated registry](src/typings/generated/pages.ts) together. The [examples](examples/management/README.md) use Chinese field labels.

## Check and deploy

```sh
pnpm typecheck
pnpm exec tsx --test tests/*.test.ts
pnpm exec oxlint
pnpm exec eslint . --max-warnings 0
pnpm build
```

Set `VITE_MARVEL_PUBLIC_KEY` for the production build in your environment or `.env.prod.local`. Rebuild when the key changes. Serve `dist/` with a history fallback and proxy `/api/` to the backend, stripping the prefix. Follow the [deployment and rollback guide](docs/operations.md) and [real-backend test guide](docs/management-checks.md). Run write tests only in isolated environments.

## License

Marvel Admin Vuetify is distributed under the [MIT License](LICENSE). Retain all copyright notices and the [third-party notices for the table components](public/vxe-notices.txt) when distributing the application.
