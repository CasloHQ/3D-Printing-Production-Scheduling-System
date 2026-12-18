-- Preserve references from existing jobs and completed print times.
ALTER TABLE files ADD COLUMN removed_at timestamptz;
ALTER TABLE jobs ADD COLUMN removed_at timestamptz;
ALTER TABLE printers ADD COLUMN removed_at timestamptz;
ALTER TABLE projects ADD COLUMN removed_at timestamptz;

CREATE UNIQUE INDEX active_printer_name ON printers(name) WHERE removed_at IS NULL;
CREATE UNIQUE INDEX active_project_product ON projects(product) WHERE removed_at IS NULL;
CREATE INDEX cancelled_jobs ON jobs(task_id) WHERE removed_at IS NOT NULL AND actual_start IS NULL;
ALTER TABLE printers DROP CONSTRAINT printers_name_key;
ALTER TABLE projects DROP CONSTRAINT projects_product_key;
