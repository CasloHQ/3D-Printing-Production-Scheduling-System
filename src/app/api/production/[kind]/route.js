import { ProductionService } from "../../../../server/production.mjs";
import { failure } from "../../../../server/errors.mjs";

const destinations = new Map([
  ["project", "/projects"],
  ["printer", "/printers"],
  ["task", "/tasks"],
  ["settings", "/settings"],
  ["event", "/"],
  ["removeFile", "/projects"],
  ["removePrinter", "/printers"],
  ["removeTask", "/tasks"],
  ["removeJob", "/"],
]);

export async function POST(request, { params }) {
  const { kind } = await params;
  const target = destinations.get(kind);
  if (!target) return new Response("Unknown operation.", { status: 404 });
  const origin = request.headers.get("origin");
  if (
    !URL.canParse(origin) ||
    new URL(origin).host !== request.headers.get("host")
  )
    return new Response("Submit this form from the local workspace.", {
      status: 403,
    });
  const json = request.headers.get("accept")?.includes("application/json");
  try {
    await new ProductionService()[kind](await request.formData());
    return json
      ? Response.json({ success: true })
      : new Response(null, { status: 303, headers: { Location: target } });
  } catch (error) {
    const result = failure(error);
    return json
      ? Response.json(result, { status: 400 })
      : new Response(result.error, { status: 400 });
  }
}
