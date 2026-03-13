-- Create the time_entries table
CREATE TABLE time_entries (
  id UUID DEFAULT extensions.uuid_generate_v4() PRIMARY KEY,
  "userId" UUID REFERENCES auth.users NOT NULL,
  date DATE NOT NULL,
  category VARCHAR(255) NOT NULL,
  hours NUMERIC(4,2) NOT NULL,
  description TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- Turn on Row Level Security (RLS)
ALTER TABLE time_entries ENABLE ROW LEVEL SECURITY;

-- Allow users to read only their own entries
CREATE POLICY "Users can view their own entries"
  ON time_entries FOR SELECT
  USING (auth.uid() = "userId");

-- Allow users to insert their own entries
CREATE POLICY "Users can insert their own entries"
  ON time_entries FOR INSERT
  WITH CHECK (auth.uid() = "userId");

-- Allow users to update their own entries
CREATE POLICY "Users can update their own entries"
  ON time_entries FOR UPDATE
  USING (auth.uid() = "userId");

-- Allow users to delete their own entries
CREATE POLICY "Users can delete their own entries"
  ON time_entries FOR DELETE
  USING (auth.uid() = "userId");
