import { ListChecks, ListPlus, Box } from "lucide-react";
import Link from "next/link";
import { getProjects, getTasks } from "../../server/queries.mjs";
import { Form, Remove } from "../../components/forms";
import { Heading, Panel, Empty, Stamp, Status } from "../../components/display";
export default async function Tasks() {
  const [projects, tasks] = await Promise.all([getProjects(), getTasks()]);
  return (
    <>
      <Heading
        title="Production tasks"
        description="Set quantities and deadlines for your registered projects."
      />
      <Panel title="Create a task" icon={ListPlus}>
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
          <Empty icon={Box} title="Start with a project">
            <Link href="/projects">Register a project</Link> to create your
            first task.
          </Empty>
        )}
      </Panel>
      <Panel title="Task register" icon={ListChecks} count={tasks.length}>
        {!tasks.length ? (
          <Empty title="No production tasks yet" icon={ListChecks}>
            Scheduled tasks and their deadlines will appear here.
          </Empty>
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
                    "Action",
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
                    <td data-label="Quantity">{t.quantity}</td>
                    <td data-label="Jobs finished">
                      <div>
                        <progress
                          value={t.complete}
                          max={t.total}
                          aria-label="Jobs finished"
                        />{" "}
                        {t.complete} / {t.total}
                        {t.cancelled > 0 && (
                          <small>{t.cancelled} cancelled</small>
                        )}
                      </div>
                    </td>
                    <td data-label="Deadline">
                      <Stamp value={t.deadline} />
                    </td>
                    <td data-label="Finish">
                      <Stamp value={t.eta} />
                    </td>
                    <td data-label="Status">
                      <Status
                        tone={
                          t.cancelled || !t.eta || t.eta > t.deadline
                            ? "warn"
                            : "active"
                        }
                      >
                        {t.cancelled
                          ? "Partially cancelled"
                          : !t.eta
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
                    <td>
                      <Remove
                        item="Task"
                        id={t.id}
                        name={t.model + " · Task #" + t.id}
                        running={t.running}
                      >
                        This removes the task and all its jobs from the
                        schedule, including completed entries. The remaining
                        queue will be replanned.
                      </Remove>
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
