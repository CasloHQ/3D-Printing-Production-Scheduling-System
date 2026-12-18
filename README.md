# Printworks

A local Next.js and PostgreSQL application for scheduling 3D print production. The five screens cover projects, production tasks, printers, configuration, and a per-printer timeline. The [software requirements specification](Docs/3D%20Printing%20Management%20SRS.pdf) describes the operator workflow.

## Run locally

Install Node.js 22.9+ and PostgreSQL. With PostgreSQL running and a local role permitted to create databases, run these commands from the repository root.

```sh
createdb print_production
cp .env.example .env
npm ci
npm run db:migrate
npm run dev
```

Open [the local application](http://127.0.0.1:3000). Adjust `DATABASE_URL` in `.env` for your database credentials. Set `GCODE_ROOT` to the default directory for relative G-code paths and `TZ` to the workshop's IANA time zone. The example uses Asia/Colombo. Restart the app after changing the environment. For a production build use `npm run build` and `npm start`. For LAN development run `./run-dev.sh` and open its printed network address on the other device. The production start command binds to loopback.

## Run a production task

1. In **Printers**, register a machine. Leave its changeover delay blank to inherit the global setting.
2. In **Settings**, set the operator sleep window and global changeover delay. Equal start and end times disable the sleep window.
3. In **Projects**, click **Choose folder…** to select a folder on the device using the browser. The browser inspects the files locally and registers their names and scheduling details. To inspect a drive mounted on the server, enter its folder path and click **Inspect folder**. Review the files and register the model with a unique Product ID. The importer reads regular `.gcode` files directly inside the folder. It recognizes Cura TIME and Prusa-style estimated printing time comments. Enter minutes manually when a file lacks an estimate.
4. In **Tasks**, select the project, enter a quantity and a local deadline, and create the task. The task register shows completion counts, estimated finish and deadline risk.
5. In **Schedule**, browse dates and select a timeline block to locate its job. Mark the job started when printing begins and complete it when the printer finishes. These events record timestamps and recalculate pending work.

## Scheduling decisions

The SRS leaves several operating rules open. This implementation uses the following assumptions.

- Each file represents a required component. Per file, a task creates the requested quantity divided by units per execution, rounded up. Each file's estimate and yield are saved at registration.
- Enabled printers can run any registered file. The scheduling engine orders work by deadline, assigns it to the first available printer, and favors longer jobs that can continue into a sleep window. This heuristic produces estimates and can miss a feasible arrangement. Tasks without available machines remain queued.
- Operators start and finish jobs manually. Planned starts observe sleep hours. A manual start records what actually happened, including an early start, and requires a free printer that has finished its changeover.
- Schedule changes replan all pending jobs. Started jobs retain their planned and actual times for comparison. A completed job releases its machine after the effective delay. An unfinished job keeps the printer occupied until the operator records completion.
- G-code stays on the application host. PostgreSQL stores project metadata and schedule state. The application does not transmit instructions to printers.

## Structure and verification

| Directory | Responsibility |
| --- | --- |
| `src/app` | Next.js App Router screens and server action entry points |
| `src/components` | Navigation, accessible forms, tables and the timeline |
| `src/domain` | Scheduling rules, the sleep window and input validation |
| `src/server` | Application service, PostgreSQL queries and transactions, and local G-code inspection |
| `db/migrations` | Ordered SQL migrations applied atomically by the migration runner |
| `tests` | Scheduling rules, metadata parsing and PostgreSQL workflow verification |

The production service serializes writes with a PostgreSQL transaction-scoped advisory lock. Task expansion, job events and their resulting schedule are committed together. A database constraint allows only one running job per printer.

```sh
npm test
TEST_DATABASE_URL=postgresql://localhost/print_production npm test
npm run build
```

The database-backed test creates and removes an isolated schema and requires permission to create schemas in the test database. It covers migration replay, multi-unit file expansion, capacity changes, deadline conflicts, concurrent starts and completion. Without a test database URL, the domain tests run and the integration test is skipped.
