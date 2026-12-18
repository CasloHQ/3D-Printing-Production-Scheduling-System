import { database } from "./db.mjs";

async function rows(sql) {
  return (await database().query(sql)).rows;
}
export const getSettings = async () =>
  (await rows("SELECT * FROM settings"))[0];
export const getPrinters = () =>
  rows(`SELECT p.*, f.name AS running,
  coalesce((SELECT max(h.actual_end) FROM jobs h WHERE h.printer_id=p.id)
    + coalesce(p.delay_minutes,s.delay_minutes)*interval '1 minute' > now(), false) AS changing
  FROM printers p CROSS JOIN settings s
  LEFT JOIN jobs j ON j.printer_id=p.id AND j.actual_start IS NOT NULL AND j.actual_end IS NULL
  LEFT JOIN files f ON f.id=j.file_id WHERE p.removed_at IS NULL ORDER BY p.id`);
export const getProjects = () =>
  rows(
    `SELECT p.*,json_agg(f ORDER BY f.name) AS files FROM projects p JOIN files f ON f.project_id=p.id
     WHERE p.removed_at IS NULL AND f.removed_at IS NULL GROUP BY p.id ORDER BY p.id DESC`,
  );
export const getTasks = () =>
  rows(`SELECT t.*,p.model,count(j.id)::int AS total,count(j.actual_end)::int AS complete,
  bool_or(j.actual_start IS NOT NULL AND j.actual_end IS NULL) AS running,
  (SELECT count(*)::int FROM jobs removed WHERE removed.task_id=t.id
    AND removed.removed_at IS NOT NULL AND removed.actual_start IS NULL) AS cancelled,
  CASE WHEN count(j.printer_id)=count(*) THEN max(coalesce(j.actual_end,j.actual_start+f.minutes*interval '1 minute',j.planned_end)) END AS eta
  FROM tasks t JOIN projects p ON p.id=t.project_id JOIN jobs j ON j.task_id=t.id JOIN files f ON f.id=j.file_id
  WHERE j.removed_at IS NULL GROUP BY t.id,p.model ORDER BY t.deadline,t.id`);
export const getJobs = () =>
  rows(`SELECT j.*, f.name,f.minutes,p.model,t.deadline,pr.name AS printer,
  coalesce(j.actual_start,j.planned_start) AS start, coalesce(j.actual_end,j.actual_start+f.minutes*interval '1 minute',j.planned_end) AS finish
  FROM jobs j JOIN files f ON f.id=j.file_id JOIN tasks t ON t.id=j.task_id JOIN projects p ON p.id=t.project_id
  LEFT JOIN printers pr ON pr.id=j.printer_id WHERE j.removed_at IS NULL ORDER BY start NULLS LAST,j.id`);
