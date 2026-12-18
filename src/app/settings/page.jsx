import { getSettings } from "../../server/queries.mjs";
import { Form } from "../../components/forms";
import { Heading, Panel } from "../../components/display";
export default async function Settings() {
  const s = await getSettings();
  return (
    <>
      <Heading
        title="Configuration"
        description="Set the operating hours and changeover rules used by the scheduler."
      />
      <Panel title="Scheduling rules">
        <Form kind="settings">
          <div className="pair">
            <label>
              Operator sleep starts
              <input
                type="time"
                name="start"
                defaultValue={s.sleep_start.slice(0, 5)}
                required
              />
            </label>
            <label>
              Operator sleep ends
              <input
                type="time"
                name="end"
                defaultValue={s.sleep_end.slice(0, 5)}
                required
              />
            </label>
          </div>
          <p>
            Prints can run overnight. New starts are planned during waking
            hours. Set equal times to disable the sleep window.
          </p>
          <label>
            Global changeover delay (minutes)
            <input
              type="number"
              name="delay"
              defaultValue={s.delay_minutes}
              min="0"
              max="1440"
              required
            />
          </label>
        </Form>
      </Panel>
      <Panel title="Local environment">
        <dl>
          <dt>Workshop time zone</dt>
          <dd>{Intl.DateTimeFormat().resolvedOptions().timeZone}</dd>
          <dt>G-code root for relative paths</dt>
          <dd>{process.env.GCODE_ROOT || "./gcode"}</dd>
        </dl>
      </Panel>
    </>
  );
}
