# Marvel Admin Vuetify

[简体中文](README.md) · [Operations](docs/operations.md) · [Component guide](docs/components.md) · [Page generator](examples/management/README.md)

A Vue 3, Vuetify 4 and TypeScript frontend for [RuoYi-Cloud-Plus 6.1.0](https://gitee.com/dromara/RuoYi-Cloud-Plus/tree/8bb23fa703bf53eb023a3e520ffe860d5e44cde3). The app uses the gateway for authentication, menus, system administration, monitoring, workflow approvals and code generation. It requires a running backend.

## Run locally

Use Node.js 24 and pnpm 11.28.5 to match CI. Start the [backend services](docs/operations.md#启动后端) first. Run these commands in the frontend repository.

```sh
pnpm install --frozen-lockfile
curl -fsS http://127.0.0.1:8080/auth/code
pnpm dev
```

Check for business code 200 and open [the development site](http://127.0.0.1:9527). Sign in with a test account. Override `VITE_SERVICE_BASE_URL` in `.env.test.local` to use another gateway. Restart Vite after changing the environment.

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

Serve `dist/` with a history fallback and proxy `/api/` to the gateway, stripping the prefix. Follow the [deployment and rollback guide](docs/operations.md) and [real-backend test guide](docs/management-checks.md). Run write tests only in isolated environments.

Derived from SoybeanAdmin. Retain the [MIT license](LICENSE) and [third-party notices](public/vxe-notices.txt) when distributing the application.
