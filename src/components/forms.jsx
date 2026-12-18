"use client";
import { useActionState, useState } from "react";
import { useRouter } from "next/navigation";
import { chooseFolder, scan } from "../app/actions";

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
export function ProjectForm() {
  const [state, action, pending] = useActionState(scan, null);
  const [folder, setFolder] = useState("");
  const [choosing, setChoosing] = useState(false);
  const [pickerError, setPickerError] = useState("");

  async function browse() {
    setChoosing(true);
    setPickerError("");
    try {
      const result = await chooseFolder();
      if (result.folder) setFolder(result.folder);
      if (result.error) setPickerError(result.error);
    } catch {
      setPickerError("Could not reach the folder picker. Enter the folder path to continue.");
    } finally {
      setChoosing(false);
    }
  }

  return (
    <>
      <form
        action={action}
        onReset={(e) => e.preventDefault()}
        className="fields"
      >
        <label>
          Local G-code folder
          <input
            name="folder"
            value={folder}
            onChange={(event) => setFolder(event.target.value)}
            required
            placeholder="e.g. /Volumes/Prints/enclosure"
          />
          <small>Enter a full path on any mounted drive, or a folder relative to the G-code root.</small>
        </label>
        <div className="form-end">
          <button type="button" onClick={browse} disabled={choosing || pending}>
            {choosing ? "Choosing…" : "Choose folder…"}
          </button>
          <button disabled={choosing || pending}>
            {pending ? "Reading…" : "Inspect folder"}
          </button>
        </div>
        {(pickerError || state?.error) && (
          <span role="alert" className="error">
            {pickerError || state.error}
          </span>
        )}
      </form>
      {state?.files && state.input === folder && (
        <Form
          key={JSON.stringify(state)}
          kind="project"
          label="Register project"
        >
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
            <fieldset key={file.name}>
              <legend>{file.name}</legend>
              <input type="hidden" name="filename" value={file.name} />
              <div className="pair">
                <label>
                  Duration (minutes)
                  <input
                    type="number"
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
                    name="units"
                    min="1"
                    required
                    defaultValue="1"
                  />
                </label>
              </div>
            </fieldset>
          ))}
        </Form>
      )}
    </>
  );
}
