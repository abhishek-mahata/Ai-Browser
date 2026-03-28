-- Search history
CREATE TABLE search_history (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid REFERENCES auth.users NOT NULL,
  query text NOT NULL,
  providers_used text[] NOT NULL,
  results_count int NOT NULL DEFAULT 0,
  clicked_results jsonb DEFAULT '[]',
  created_at timestamptz DEFAULT now()
);
CREATE INDEX idx_search_history_user_time
  ON search_history (user_id, created_at DESC);

-- User interest profile
CREATE TABLE user_interests (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid REFERENCES auth.users NOT NULL,
  category_name text NOT NULL,
  weight float NOT NULL DEFAULT 0.5 CHECK (weight >= 0 AND weight <= 1),
  keywords text[] DEFAULT '{}',
  source text NOT NULL DEFAULT 'auto' CHECK (source IN ('auto', 'manual')),
  last_updated timestamptz DEFAULT now(),
  UNIQUE (user_id, category_name)
);

-- User settings (synced)
CREATE TABLE user_settings (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid REFERENCES auth.users UNIQUE NOT NULL,
  settings_json jsonb NOT NULL DEFAULT '{}',
  updated_at timestamptz DEFAULT now()
);

-- Search cache (server-side, optional)
CREATE TABLE search_cache (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  query_hash text NOT NULL,
  provider text NOT NULL,
  results jsonb NOT NULL,
  expires_at timestamptz NOT NULL,
  created_at timestamptz DEFAULT now()
);
CREATE INDEX idx_cache_lookup ON search_cache (query_hash, provider);

-- Row Level Security
ALTER TABLE search_history ENABLE ROW LEVEL SECURITY;
ALTER TABLE user_interests ENABLE ROW LEVEL SECURITY;
ALTER TABLE user_settings ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users own their history" ON search_history
  FOR ALL USING (auth.uid() = user_id);
CREATE POLICY "Users own their interests" ON user_interests
  FOR ALL USING (auth.uid() = user_id);
CREATE POLICY "Users own their settings" ON user_settings
  FOR ALL USING (auth.uid() = user_id);

-- Enable realtime for cross-device sync
ALTER PUBLICATION supabase_realtime ADD TABLE user_interests;
ALTER PUBLICATION supabase_realtime ADD TABLE user_settings;
