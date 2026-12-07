CREATE TABLE IF NOT EXISTS countries (name text PRIMARY KEY);
CREATE TABLE IF NOT EXISTS states (country text REFERENCES countries, name text, PRIMARY KEY(country,name));
CREATE TABLE IF NOT EXISTS destinations (
 id text PRIMARY KEY, name text NOT NULL, country text NOT NULL, region text NOT NULL, category text NOT NULL,
 data jsonb NOT NULL, active boolean NOT NULL DEFAULT true, created_at timestamptz DEFAULT now(),
 FOREIGN KEY(country,region) REFERENCES states(country,name)
);
CREATE INDEX IF NOT EXISTS destination_filter ON destinations(country,region,category) WHERE active;
CREATE TABLE IF NOT EXISTS users (
 id uuid PRIMARY KEY, email text UNIQUE NOT NULL, password text, name text NOT NULL, phone text DEFAULT '', country text DEFAULT '',
 lang text NOT NULL CHECK(lang IN ('en','hi','kn')), photo text DEFAULT '', preferences text DEFAULT '',
 verified boolean NOT NULL DEFAULT false, active boolean NOT NULL DEFAULT true, created_at timestamptz DEFAULT now()
);
CREATE TABLE IF NOT EXISTS admins (user_id uuid PRIMARY KEY REFERENCES users ON DELETE CASCADE);
CREATE TABLE IF NOT EXISTS sessions (token text PRIMARY KEY, user_id uuid NOT NULL REFERENCES users ON DELETE CASCADE, expires timestamptz NOT NULL);
CREATE INDEX IF NOT EXISTS sessions_user ON sessions(user_id);
CREATE TABLE IF NOT EXISTS auth_tokens (token text PRIMARY KEY, user_id uuid NOT NULL REFERENCES users ON DELETE CASCADE, kind text NOT NULL, expires timestamptz NOT NULL);
CREATE TABLE IF NOT EXISTS trips (
 id uuid PRIMARY KEY, user_id uuid NOT NULL REFERENCES users ON DELETE CASCADE, title text NOT NULL, departure date NOT NULL,
 public boolean NOT NULL DEFAULT false, created_at timestamptz DEFAULT now()
);
CREATE INDEX IF NOT EXISTS trips_user ON trips(user_id,created_at DESC);
CREATE TABLE IF NOT EXISTS itineraries (trip_id uuid PRIMARY KEY REFERENCES trips ON DELETE CASCADE, data jsonb NOT NULL, updated_at timestamptz DEFAULT now());
CREATE TABLE IF NOT EXISTS chat_sessions (
 id uuid PRIMARY KEY, user_id uuid NOT NULL REFERENCES users ON DELETE CASCADE, title text NOT NULL, working_until timestamptz,
 updated_at timestamptz DEFAULT now(), UNIQUE(id,user_id)
);
CREATE INDEX IF NOT EXISTS chat_user ON chat_sessions(user_id,updated_at DESC);
CREATE TABLE IF NOT EXISTS chat_messages (
 id bigserial PRIMARY KEY, session_id uuid NOT NULL, user_id uuid NOT NULL, role text NOT NULL CHECK(role IN ('user','assistant')),
 content text NOT NULL, created_at timestamptz DEFAULT now(), FOREIGN KEY(session_id,user_id) REFERENCES chat_sessions(id,user_id) ON DELETE CASCADE
);
CREATE INDEX IF NOT EXISTS messages_session ON chat_messages(session_id,id);
CREATE TABLE IF NOT EXISTS hotels (
 id text PRIMARY KEY, destination_id text REFERENCES destinations, name text NOT NULL, data jsonb NOT NULL, created_at timestamptz DEFAULT now()
);
CREATE TABLE IF NOT EXISTS restaurants (
 id text PRIMARY KEY, destination_id text REFERENCES destinations, name text NOT NULL, data jsonb NOT NULL, created_at timestamptz DEFAULT now()
);
CREATE TABLE IF NOT EXISTS reviews (
 id uuid PRIMARY KEY, user_id uuid NOT NULL REFERENCES users ON DELETE CASCADE, destination_id text NOT NULL REFERENCES destinations,
 rating int NOT NULL CHECK(rating BETWEEN 1 AND 5), body text NOT NULL, photo text DEFAULT '', status text NOT NULL DEFAULT 'pending' CHECK(status IN ('pending','published','rejected')), reported boolean DEFAULT false,
 created_at timestamptz DEFAULT now(), UNIQUE(user_id,destination_id)
);
CREATE INDEX IF NOT EXISTS reviews_destination ON reviews(destination_id,status);
CREATE TABLE IF NOT EXISTS favorites (
 user_id uuid REFERENCES users ON DELETE CASCADE, destination_id text REFERENCES destinations, created_at timestamptz DEFAULT now(),
 PRIMARY KEY(user_id,destination_id)
);
CREATE TABLE IF NOT EXISTS favorite_hotels (
 user_id uuid REFERENCES users ON DELETE CASCADE, hotel_id text REFERENCES hotels ON DELETE CASCADE, PRIMARY KEY(user_id,hotel_id)
);
CREATE TABLE IF NOT EXISTS bookmarks (
 user_id uuid REFERENCES users ON DELETE CASCADE, destination_id text REFERENCES destinations, updated_at timestamptz DEFAULT now(),
 PRIMARY KEY(user_id,destination_id)
);
CREATE TABLE IF NOT EXISTS notifications (
 id uuid PRIMARY KEY, user_id uuid NOT NULL REFERENCES users ON DELETE CASCADE, body text NOT NULL, due timestamptz NOT NULL DEFAULT now(),
 read boolean DEFAULT false, created_at timestamptz DEFAULT now()
);
CREATE INDEX IF NOT EXISTS notifications_user ON notifications(user_id,due);
CREATE TABLE IF NOT EXISTS trip_members (
 trip_id uuid REFERENCES trips ON DELETE CASCADE, user_id uuid REFERENCES users ON DELETE CASCADE,
 PRIMARY KEY(trip_id,user_id)
);

CREATE TABLE IF NOT EXISTS product_feedback (
 id uuid PRIMARY KEY,
 user_id uuid REFERENCES users ON DELETE SET NULL,
 area text NOT NULL CHECK(area IN ('itinerary','assistant')),
 rating integer NOT NULL CHECK(rating BETWEEN 1 AND 5),
 comment text NOT NULL CHECK(char_length(comment)<=1000),
 created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS product_feedback_created ON product_feedback(created_at DESC);
