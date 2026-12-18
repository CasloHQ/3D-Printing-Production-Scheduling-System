"use client";
import { useActionState, useRef, useState } from "react";
import { FolderOpen, ChevronDown, HardDrive, Trash2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { inspectSelection } from "../domain/gcode.mjs";
import { scan } from "../app/actions";

export function Form({
  kind,
  children,
  label = "Save changes",
  compact = false,
}) {
  const router = useRouter();
  const [state, setState] = useState(null);
  const [pending, setPending] = useState(false);
  const endpoint = "/api/production/" + kind;
  async function submit(event) {
    event.preventDefault();
    const form = event.currentTarget;
    setPending(true);
    setState(null);
    try {
      const response = await fetch(endpoint, {
        method: "POST",
        headers: { Accept: "application/json" },
        body: new FormData(form),
      });
      const result = await response.json();
      setState(result);
      if (response.ok) {
        if (
          kind === "task" ||
          (kind === "printer" && !form.elements.namedItem("id"))
        )
          form.reset();
        router.refresh();
      }
    } catch {
      setState({
        error:
          "Connection interrupted. Refresh to check whether the change was saved.",
      });
    } finally {
      setPending(false);
    }
  }
  return (
    <form
      method="post"
      action={endpoint}
      onSubmit={submit}
      className={compact ? "inline-form" : "fields"}
    >
      {children}
      <div className="form-end">
        <button disabled={pending}>{pending ? "Saving…" : label}</button>
        <span role="status" className={state?.error ? "error" : "success"}>
          {state?.error || (state?.success ? "Saved" : "")}
        </span>
      </div>
    </form>
  );
}
export function Remove({ item, id, name, children, running = false }) {
  const [open, setOpen] = useState(false);
  const label = "Remove " + item.toLowerCase();
  const description = running
    ? "Finish the active print first"
    : label + " " + name;
  return (
    <>
      <button
        type="button"
        className="remove"
        disabled={running}
        title={description}
        aria-label={description}
        onClick={() => setOpen(true)}
      >
        <Trash2 size={15} /> Remove
      </button>
      {open && (
        <dialog
          ref={(node) => {
            if (node && !node.open) node.showModal();
          }}
          className="confirm"
          aria-label={label}
          onClose={() => setOpen(false)}
        >
          <h3>{label}?</h3>
          <strong>{name}</strong>
          <p>{children}</p>
          <Form compact kind={"remove" + item} label={label}>
            <input type="hidden" name="id" value={id} />
            <button
              type="button"
              className="secondary"
              onClick={() => setOpen(false)}
            >
              Cancel
            </button>
          </Form>
        </dialog>
      )}
    </>
  );
}

export function ProjectForm() {
  const [serverResult, action, pending] = useActionState(scan, null);
  const [folder, setFolder] = useState("");
  const [selection, setSelection] = useState(null);
  const [reading, setReading] = useState(false);
  const picker = useRef(null);
  const state =
    selection || (serverResult?.input === folder ? serverResult : null);

  async function browse(event) {
    const files = Array.from(event.target.files);
    event.target.value = "";
    if (!files.length) return;
    setReading(true);
    setSelection(null);
    setFolder("");
    try {
      setSelection(await inspectSelection(files));
    } catch (error) {
      setSelection({
        error: error.message || "Could not read the selected folder.",
      });
    } finally {
      setReading(false);
    }
  }

  return (
    <>
      <form
        action={action}
        onReset={(e) => e.preventDefault()}
        className="fields"
      >
        <div className="folder-picker">
          <FolderOpen size={30} />
          <label htmlFor="project-directory">Local G-code folder</label>
          <small>Read .gcode files from this device.</small>
          <input
            id="project-directory"
            type="file"
            webkitdirectory=""
            multiple
            hidden
            disabled={reading || pending}
            ref={picker}
            onChange={browse}
          />
          <button
            type="button"
            onClick={() => picker.current.click()}
            disabled={reading || pending}
          >
            {reading ? "Reading…" : "Choose folder…"}
          </button>
        </div>
        <details className="server-folder">
          <summary>
            <HardDrive size={17} />
            Use a server folder
            <ChevronDown size={16} />
          </summary>
          <label>
            Folder path
            <input
              name="folder"
              value={folder}
              disabled={reading || pending}
              onChange={(event) => {
                setFolder(event.target.value);
                setSelection(null);
              }}
              required
              placeholder="e.g. /Volumes/Prints/enclosure"
            />
          </label>
          <button
            className="secondary"
            disabled={reading || pending || !folder.trim()}
          >
            {pending ? "Reading…" : "Inspect folder"}
          </button>
        </details>
        {state?.error && (
          <span role="alert" className="error">
            {state.error}
          </span>
        )}
      </form>
      {state?.files && (
        <Form
          key={JSON.stringify(state)}
          kind="project"
          label="Register project"
        >
          {selection && <input type="hidden" name="source" value="device" />}
          <input type="hidden" name="folder" value={state.folder} />
          <h3>Register files from {state.folder}</h3>
          <div className="pair">
            <label>
              Model name
              <input name="model" required />
            </label>
            <label>
              Product ID
              <input name="product" required />
            </label>
          </div>
          {state.files.map((file) => (
            <ImportFile file={file} key={file.name} />
          ))}
        </Form>
      )}
    </>
  );
}

function ImportFile({ file }) {
  const [excluded, setExcluded] = useState(false);
  return (
    <fieldset>
      <legend>{file.name}</legend>
      <input type="hidden" name="filename" value={file.name} />
      <label className="check">
        <input
          type="checkbox"
          name="exclude"
          value={file.name}
          checked={excluded}
          onChange={(event) => setExcluded(event.target.checked)}
        />
        Exclude from project
      </label>
      <div className="pair" hidden={excluded}>
        <label>
          Duration (minutes)
          <input
            type="number"
            disabled={excluded}
            name="minutes"
            min="1"
            required
            defaultValue={file.minutes ?? ""}
          />
        </label>
        <label>
          Units per execution
          <input
            type="number"
            disabled={excluded}
            name="units"
            min="1"
            required
            defaultValue="1"
          />
        </label>
      </div>
    </fieldset>
  );
}
