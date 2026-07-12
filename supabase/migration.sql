-- Controlled guest list + RSVP for Emme & Portia
-- Run in Supabase SQL Editor

CREATE TABLE IF NOT EXISTS public.wedding_guests (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  full_name text NOT NULL,
  allows_plus_one boolean NOT NULL DEFAULT false,
  secondary_guest_names text[] NOT NULL DEFAULT '{}',
  attending text CHECK (attending IS NULL OR attending IN ('yes', 'no')),
  plus_one_name text,
  message text,
  rsvp_submitted_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE UNIQUE INDEX IF NOT EXISTS wedding_guests_full_name_key
  ON public.wedding_guests (lower(trim(full_name)));

ALTER TABLE public.wedding_guests ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Guests can search names" ON public.wedding_guests;
CREATE POLICY "Guests can search names"
  ON public.wedding_guests
  FOR SELECT
  TO anon, authenticated
  USING (true);

DROP POLICY IF EXISTS "Guests can submit RSVP" ON public.wedding_guests;
CREATE POLICY "Guests can submit RSVP"
  ON public.wedding_guests
  FOR UPDATE
  TO anon, authenticated
  USING (true)
  WITH CHECK (attending IS NOT NULL);

DROP POLICY IF EXISTS "Tracker can add guests" ON public.wedding_guests;
CREATE POLICY "Tracker can add guests"
  ON public.wedding_guests
  FOR INSERT
  TO anon, authenticated
  WITH CHECK (true);

DROP POLICY IF EXISTS "Tracker can delete guests" ON public.wedding_guests;
CREATE POLICY "Tracker can delete guests"
  ON public.wedding_guests
  FOR DELETE
  TO anon, authenticated
  USING (true);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.wedding_guests TO anon, authenticated;

-- If you created the table earlier, ensure these columns exist:
ALTER TABLE public.wedding_guests
  ADD COLUMN IF NOT EXISTS plus_one_name text;

ALTER TABLE public.wedding_guests
  ADD COLUMN IF NOT EXISTS allows_plus_one boolean NOT NULL DEFAULT false;

ALTER TABLE public.wedding_guests
  ADD COLUMN IF NOT EXISTS secondary_guest_names text[] NOT NULL DEFAULT '{}';

-- Sample guests (edit or add your full list in Table Editor)
INSERT INTO public.wedding_guests (full_name)
SELECT name FROM (VALUES
  ('Juan Dela Cruz'),
  ('Maria Santos'),
  ('Emme Garcia'),
  ('Portia Reyes')
) AS t(name)
WHERE NOT EXISTS (SELECT 1 FROM public.wedding_guests LIMIT 1);
