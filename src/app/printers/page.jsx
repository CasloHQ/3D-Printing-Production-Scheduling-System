import { Printer, PlusCircle, ChevronDown } from "lucide-react";
import { getPrinters } from "../../server/queries.mjs";
import { Heading, Panel, Empty, Status } from "../../components/display";
import { Form, Remove } from "../../components/forms";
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
      <div className="split">
        <Panel title="Add a printer" icon={PlusCircle}>
          <Form kind="printer" label="Add printer">
            <Fields />
          </Form>
        </Panel>
        <Panel title="Printer fleet" icon={Printer} count={printers.length}>
          {!printers.length && (
            <Empty title="No printers yet" icon={Printer}>
              Enter a printer name to add it to the schedule.
            </Empty>
          )}
          {printers.map((p) => (
            <details key={p.id}>
              <summary>
                <Printer size={18} />
                <strong>{p.name}</strong>
                <Status
                  tone={
                    p.running
                      ? "planned"
                      : !p.enabled
                        ? "done"
                        : p.changing
                          ? "warn"
                          : "active"
                  }
                >
                  {p.running
                    ? "Printing"
                    : !p.enabled
                      ? "Offline"
                      : p.changing
                        ? "Changeover"
                        : "Available"}
                </Status>
                <ChevronDown size={16} />
              </summary>
              <div className="detail-body">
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
                <Remove
                  item="Printer"
                  id={p.id}
                  name={p.name}
                  running={!!p.running}
                >
                  Queued jobs will move to available printers or wait for
                  capacity. Completed jobs keep their printer history.
                </Remove>
              </div>
            </details>
          ))}
        </Panel>
      </div>
    </>
  );
}
