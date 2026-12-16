import { getPrinters } from "../../server/queries.mjs";
import { Heading, Panel, Empty, Status } from "../../components/display";
import { Form } from "../../components/forms";
function Fields({ printer }) {
  return (
    <div className="pair">
      <label>
        Printer name
        <input
          name="name"
          required
          defaultValue={printer?.name}
          placeholder="e.g. Workshop A"
        />
      </label>
      <label>
        Changeover delay (minutes)
        <input
          name="delay"
          type="number"
          min="0"
          max="1440"
          placeholder="Use global setting"
          defaultValue={printer?.delay_minutes}
        />
      </label>
    </div>
  );
}
export default async function Printers() {
  const printers = await getPrinters();
  return (
    <>
      <Heading
        title="Printers"
        description="Manage machine capacity and printer-specific changeover times."
      />
      <Panel title="Add a printer">
        <Form kind="printer" label="Add printer">
          <Fields />
        </Form>
      </Panel>
      <Panel title="Printer fleet">
        {!printers.length && (
          <Empty>Add a printer to make it available for scheduling.</Empty>
        )}
        {printers.map((p) => (
          <details key={p.id}>
            <summary>
              {p.name}{" "}
              <Status tone={p.running ? "active" : ""}>
                {p.running
                  ? "Printing"
                  : !p.enabled
                    ? "Offline"
                    : p.changing
                      ? "Changeover"
                      : "Available"}
              </Status>
            </summary>
            {p.running && <p>Printing {p.running}</p>}
            <Form kind="printer">
              <input type="hidden" name="id" value={p.id} />
              <Fields printer={p} />
              <label className="check">
                <input
                  type="checkbox"
                  name="enabled"
                  defaultChecked={p.enabled}
                />
                Accept future jobs
              </label>
            </Form>
          </details>
        ))}
      </Panel>
    </>
  );
}
