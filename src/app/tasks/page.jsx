import Link from "next/link";
import { getProjects, getTasks } from "../../server/queries.mjs";
import { Form } from "../../components/forms";
import { Heading, Panel, Empty, Stamp, Status } from "../../components/display";
export default async function Tasks() {
  const [projects, tasks] = await Promise.all([getProjects(), getTasks()]);
  return (
    <>
      <Heading
        title="Production tasks"
        description="Set quantities and deadlines for your registered projects."
      />
      <Panel title="Create a task">
        {projects.length ? (
          <Form kind="task" label="Create and schedule">
            <label>
              Project
              <select name="project">
                {projects.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.model} · {p.product}
                  </option>
                ))}
              </select>
            </label>
            <div className="pair">
              <label>
                Required quantity
                <input
                  type="number"
                  name="quantity"
                  min="1"
                  max="100000"
                  defaultValue="1"
                  required
                />
              </label>
              <label>
                Deadline ({Intl.DateTimeFormat().resolvedOptions().timeZone})
                <input type="datetime-local" name="deadline" required />
              </label>
            </div>
          </Form>
        ) : (
          <Empty>
            <Link href="/projects">Register a project</Link> to create your
            first task.
          </Empty>
        )}
      </Panel>
      <Panel title="Task register">
        {!tasks.length ? (
          <Empty>No production tasks yet.</Empty>
        ) : (
          <div className="scroll">
            <table>
              <thead>
                <tr>
                  {[
                    "Project",
                    "Quantity",
                    "Jobs finished",
                    "Deadline",
                    "Estimated / actual finish",
                    "Status",
                  ].map((h) => (
                    <th key={h}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {tasks.map((t) => (
                  <tr key={t.id}>
                    <td>
                      {t.model}
                      <small>Task #{t.id}</small>
                    </td>
                    <td>{t.quantity}</td>
                    <td>
                      {t.complete} / {t.total}
                    </td>
                    <td>
                      <Stamp value={t.deadline} />
                    </td>
                    <td>
                      <Stamp value={t.eta} />
                    </td>
                    <td>
                      <Status tone={t.eta > t.deadline ? "warn" : ""}>
                        {!t.eta
                          ? "Awaiting capacity"
                          : t.complete === t.total
                            ? t.eta > t.deadline
                              ? "Finished late"
                              : "Complete"
                            : t.eta > t.deadline
                              ? "Deadline at risk"
                              : "On track"}
                      </Status>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Panel>
    </>
  );
}
