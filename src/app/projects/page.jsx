import { getProjects } from "../../server/queries.mjs";
import { ProjectForm } from "../../components/forms";
import { Heading, Panel, Empty } from "../../components/display";
export default async function Projects() {
  const projects = await getProjects();
  return (
    <>
      <Heading
        title="Projects"
        description="Reusable models and the G-code files that make each product."
      />
      <Panel title="Register a project">
        <ProjectForm />
      </Panel>
      <Panel title="Project library">
        {!projects.length && (
          <Empty>Your registered projects will appear here.</Empty>
        )}
        {projects.map((p) => (
          <details key={p.id}>
            <summary>
              {p.model}{" "}
              <small>
                {p.product} · {p.files.length} files
              </small>
            </summary>
            <p>Folder · {p.folder}</p>
            {p.files.map((f) => (
              <p key={f.id}>
                {f.name} · {f.minutes} min · {f.units} units per run
              </p>
            ))}
          </details>
        ))}
      </Panel>
    </>
  );
}
