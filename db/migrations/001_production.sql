CREATE TABLE settings (
  id boolean PRIMARY KEY DEFAULT true CHECK (id),
  sleep_start time NOT NULL DEFAULT '23:00',
  sleep_end time NOT NULL DEFAULT '07:00',
  delay_minutes integer NOT NULL DEFAULT 10 CHECK (delay_minutes >= 0)
);
INSERT INTO settings DEFAULT VALUES;
CREATE TABLE printers (
  id integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  name text NOT NULL UNIQUE,
  enabled boolean NOT NULL DEFAULT true,
  delay_minutes integer CHECK (delay_minutes >= 0)
);
CREATE TABLE projects (
  id integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  model text NOT NULL, product text NOT NULL UNIQUE, folder text NOT NULL
);
CREATE TABLE files (
  id integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  project_id integer NOT NULL REFERENCES projects, name text NOT NULL,
  minutes integer NOT NULL CHECK (minutes > 0), units integer NOT NULL CHECK (units > 0),
  UNIQUE(project_id,name)
);
CREATE TABLE tasks (
  id integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  project_id integer NOT NULL REFERENCES projects,
  quantity integer NOT NULL CHECK (quantity > 0), deadline timestamptz NOT NULL
);
CREATE TABLE jobs (
  id integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  task_id integer NOT NULL REFERENCES tasks, file_id integer NOT NULL REFERENCES files,
  printer_id integer REFERENCES printers, planned_start timestamptz, planned_end timestamptz,
  actual_start timestamptz, actual_end timestamptz,
  CHECK ((printer_id IS NULL) = (planned_start IS NULL)),
  CHECK ((planned_start IS NULL) = (planned_end IS NULL)),
  CHECK (planned_end > planned_start),
  CHECK (actual_start IS NULL OR printer_id IS NOT NULL),
  CHECK (actual_end IS NULL OR (actual_start IS NOT NULL AND actual_end >= actual_start))
);
CREATE UNIQUE INDEX one_running_job ON jobs(printer_id) WHERE actual_start IS NOT NULL AND actual_end IS NULL;
CREATE INDEX queued_jobs ON jobs(task_id) WHERE actual_start IS NULL;
