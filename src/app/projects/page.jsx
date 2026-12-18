import {
  Box,
  ChevronDown,
  FileCode2,
  FolderOpen,
  FolderPlus,
  Library,
} from "lucide-react";
import { getProjects } from "../../server/queries.mjs";
import { ProjectForm, Remove } from "../../components/forms";
import { Heading, Panel, Empty } from "../../components/display";

export default async function Projects() {
  const projects = await getProjects();
  return (
    <>
      <Heading
        title="Projects"
        description="Manage reusable models and their G-code files."
      />
      <div className="split">
        <Panel title="Register a project" icon={FolderPlus}>
          <ProjectForm />
        </Panel>
        <Panel title="Project library" icon={Library} count={projects.length}>
          {!projects.length && (
            <Empty title="No projects yet" icon={Box}>
              Choose a G-code folder to register your first model.
            </Empty>
          )}
          {projects.map((project) => (
            <details key={project.id}>
              <summary>
                <Box size={18} />
                <strong>
                  {project.model}
                  <small>{project.product}</small>
                </strong>
                <small>
                  {project.files.length}{" "}
                  {project.files.length === 1 ? "file" : "files"}
                </small>
                <ChevronDown size={16} />
              </summary>
              <div className="detail-body">
                <p className="file">
                  <FolderOpen size={16} />
                  {project.folder}
                </p>
                {project.files.map((file) => (
                  <div className="file library-file" key={file.id}>
                    <FileCode2 size={16} />
                    <div>
                      {file.name}
                      <small>
                        {file.minutes} min · {file.units} per run
                      </small>
                    </div>
                    <Remove item="File" id={file.id} name={file.name}>
                      Remove this file from {project.model} for future tasks.
                      Existing jobs and the original file on disk are preserved.
                      Removing the last file also removes the project from the
                      library.
                    </Remove>
                  </div>
                ))}
              </div>
            </details>
          ))}
        </Panel>
      </div>
    </>
  );
}
