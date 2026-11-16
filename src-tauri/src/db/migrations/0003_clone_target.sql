-- Un clonado puede escribir en un archivo de imagen o en otro disco físico.
ALTER TABLE clone_jobs ADD COLUMN target_kind TEXT NOT NULL DEFAULT 'image' CHECK (target_kind IN ('image','disk'));
ALTER TABLE clone_jobs ADD COLUMN target_device_id TEXT REFERENCES devices(id);
ALTER TABLE clone_jobs ADD COLUMN bytes_total INTEGER NOT NULL DEFAULT 0;
