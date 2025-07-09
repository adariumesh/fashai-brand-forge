-- Add collaboration features to the database

-- Create collaboration_sessions table
CREATE TABLE IF NOT EXISTS collaboration_sessions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  design_id uuid NOT NULL,
  room_id text NOT NULL UNIQUE,
  creator_id uuid NOT NULL,
  title text NOT NULL,
  description text,
  is_active boolean DEFAULT true,
  is_public boolean DEFAULT false,
  max_participants integer DEFAULT 10,
  session_timeout_minutes integer DEFAULT 30,
  created_at timestamp with time zone DEFAULT timezone('utc'::text, now()) NOT NULL,
  updated_at timestamp with time zone DEFAULT timezone('utc'::text, now()) NOT NULL,
  expires_at timestamp with time zone,
  CONSTRAINT fk_collaboration_creator FOREIGN KEY (creator_id) REFERENCES auth.users(id) ON DELETE CASCADE
);

-- Create collaboration_participants table
CREATE TABLE IF NOT EXISTS collaboration_participants (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  session_id uuid NOT NULL,
  user_id uuid NOT NULL,
  role text NOT NULL DEFAULT 'viewer' CHECK (role IN ('owner', 'editor', 'commenter', 'viewer')),
  can_edit boolean DEFAULT false,
  can_comment boolean DEFAULT true,
  can_share boolean DEFAULT false,
  can_invite boolean DEFAULT false,
  can_delete boolean DEFAULT false,
  can_change_permissions boolean DEFAULT false,
  joined_at timestamp with time zone DEFAULT timezone('utc'::text, now()) NOT NULL,
  last_active timestamp with time zone DEFAULT timezone('utc'::text, now()) NOT NULL,
  is_active boolean DEFAULT true,
  user_color text,
  CONSTRAINT fk_collaboration_session FOREIGN KEY (session_id) REFERENCES collaboration_sessions(id) ON DELETE CASCADE,
  CONSTRAINT fk_collaboration_user FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE CASCADE,
  UNIQUE(session_id, user_id)
);

-- Create collaboration_settings table
CREATE TABLE IF NOT EXISTS collaboration_settings (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  design_id uuid NOT NULL UNIQUE,
  settings jsonb DEFAULT '{}'::jsonb,
  created_at timestamp with time zone DEFAULT timezone('utc'::text, now()) NOT NULL,
  updated_at timestamp with time zone DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- Create collaboration_activities table
CREATE TABLE IF NOT EXISTS collaboration_activities (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  session_id uuid NOT NULL,
  user_id uuid NOT NULL,
  activity_type text NOT NULL,
  activity_data jsonb DEFAULT '{}'::jsonb,
  object_id text,
  created_at timestamp with time zone DEFAULT timezone('utc'::text, now()) NOT NULL,
  CONSTRAINT fk_activity_session FOREIGN KEY (session_id) REFERENCES collaboration_sessions(id) ON DELETE CASCADE,
  CONSTRAINT fk_activity_user FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE CASCADE
);

-- Create collaboration_comments table
CREATE TABLE IF NOT EXISTS collaboration_comments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  session_id uuid NOT NULL,
  author_id uuid NOT NULL,
  content text NOT NULL,
  position_x real NOT NULL,
  position_y real NOT NULL,
  is_resolved boolean DEFAULT false,
  resolved_by uuid,
  resolved_at timestamp with time zone,
  created_at timestamp with time zone DEFAULT timezone('utc'::text, now()) NOT NULL,
  updated_at timestamp with time zone DEFAULT timezone('utc'::text, now()) NOT NULL,
  CONSTRAINT fk_comment_session FOREIGN KEY (session_id) REFERENCES collaboration_sessions(id) ON DELETE CASCADE,
  CONSTRAINT fk_comment_author FOREIGN KEY (author_id) REFERENCES auth.users(id) ON DELETE CASCADE,
  CONSTRAINT fk_comment_resolver FOREIGN KEY (resolved_by) REFERENCES auth.users(id) ON DELETE SET NULL
);

-- Create collaboration_comment_replies table
CREATE TABLE IF NOT EXISTS collaboration_comment_replies (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  comment_id uuid NOT NULL,
  author_id uuid NOT NULL,
  content text NOT NULL,
  created_at timestamp with time zone DEFAULT timezone('utc'::text, now()) NOT NULL,
  CONSTRAINT fk_reply_comment FOREIGN KEY (comment_id) REFERENCES collaboration_comments(id) ON DELETE CASCADE,
  CONSTRAINT fk_reply_author FOREIGN KEY (author_id) REFERENCES auth.users(id) ON DELETE CASCADE
);

-- Create collaboration_invitations table
CREATE TABLE IF NOT EXISTS collaboration_invitations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  session_id uuid NOT NULL,
  inviter_id uuid NOT NULL,
  email text NOT NULL,
  role text NOT NULL DEFAULT 'viewer' CHECK (role IN ('editor', 'commenter', 'viewer')),
  invitation_token text NOT NULL UNIQUE,
  message text,
  status text DEFAULT 'pending' CHECK (status IN ('pending', 'accepted', 'declined', 'expired')),
  expires_at timestamp with time zone NOT NULL,
  created_at timestamp with time zone DEFAULT timezone('utc'::text, now()) NOT NULL,
  accepted_at timestamp with time zone,
  accepted_by uuid,
  CONSTRAINT fk_invitation_session FOREIGN KEY (session_id) REFERENCES collaboration_sessions(id) ON DELETE CASCADE,
  CONSTRAINT fk_invitation_inviter FOREIGN KEY (inviter_id) REFERENCES auth.users(id) ON DELETE CASCADE,
  CONSTRAINT fk_invitation_accepter FOREIGN KEY (accepted_by) REFERENCES auth.users(id) ON DELETE SET NULL
);

-- Create collaboration_canvas_objects table
CREATE TABLE IF NOT EXISTS collaboration_canvas_objects (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  session_id uuid NOT NULL,
  object_id text NOT NULL,
  object_type text NOT NULL,
  object_data jsonb NOT NULL,
  position_x real NOT NULL,
  position_y real NOT NULL,
  width real NOT NULL,
  height real NOT NULL,
  is_locked boolean DEFAULT false,
  is_visible boolean DEFAULT true,
  created_by uuid NOT NULL,
  modified_by uuid NOT NULL,
  created_at timestamp with time zone DEFAULT timezone('utc'::text, now()) NOT NULL,
  modified_at timestamp with time zone DEFAULT timezone('utc'::text, now()) NOT NULL,
  version integer DEFAULT 1,
  CONSTRAINT fk_object_session FOREIGN KEY (session_id) REFERENCES collaboration_sessions(id) ON DELETE CASCADE,
  CONSTRAINT fk_object_creator FOREIGN KEY (created_by) REFERENCES auth.users(id) ON DELETE CASCADE,
  CONSTRAINT fk_object_modifier FOREIGN KEY (modified_by) REFERENCES auth.users(id) ON DELETE CASCADE,
  UNIQUE(session_id, object_id)
);

-- Create collaboration_canvas_snapshots table
CREATE TABLE IF NOT EXISTS collaboration_canvas_snapshots (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  session_id uuid NOT NULL,
  snapshot_data jsonb NOT NULL,
  created_by uuid NOT NULL,
  created_at timestamp with time zone DEFAULT timezone('utc'::text, now()) NOT NULL,
  version integer NOT NULL,
  is_manual boolean DEFAULT false,
  description text,
  CONSTRAINT fk_snapshot_session FOREIGN KEY (session_id) REFERENCES collaboration_sessions(id) ON DELETE CASCADE,
  CONSTRAINT fk_snapshot_creator FOREIGN KEY (created_by) REFERENCES auth.users(id) ON DELETE CASCADE
);

-- Create indexes for performance
CREATE INDEX IF NOT EXISTS idx_collaboration_sessions_design_id ON collaboration_sessions(design_id);
CREATE INDEX IF NOT EXISTS idx_collaboration_sessions_room_id ON collaboration_sessions(room_id);
CREATE INDEX IF NOT EXISTS idx_collaboration_sessions_creator_id ON collaboration_sessions(creator_id);
CREATE INDEX IF NOT EXISTS idx_collaboration_sessions_active ON collaboration_sessions(is_active);

CREATE INDEX IF NOT EXISTS idx_collaboration_participants_session_id ON collaboration_participants(session_id);
CREATE INDEX IF NOT EXISTS idx_collaboration_participants_user_id ON collaboration_participants(user_id);
CREATE INDEX IF NOT EXISTS idx_collaboration_participants_active ON collaboration_participants(is_active);
CREATE INDEX IF NOT EXISTS idx_collaboration_participants_last_active ON collaboration_participants(last_active);

CREATE INDEX IF NOT EXISTS idx_collaboration_activities_session_id ON collaboration_activities(session_id);
CREATE INDEX IF NOT EXISTS idx_collaboration_activities_user_id ON collaboration_activities(user_id);
CREATE INDEX IF NOT EXISTS idx_collaboration_activities_created_at ON collaboration_activities(created_at);
CREATE INDEX IF NOT EXISTS idx_collaboration_activities_type ON collaboration_activities(activity_type);

CREATE INDEX IF NOT EXISTS idx_collaboration_comments_session_id ON collaboration_comments(session_id);
CREATE INDEX IF NOT EXISTS idx_collaboration_comments_author_id ON collaboration_comments(author_id);
CREATE INDEX IF NOT EXISTS idx_collaboration_comments_resolved ON collaboration_comments(is_resolved);

CREATE INDEX IF NOT EXISTS idx_collaboration_comment_replies_comment_id ON collaboration_comment_replies(comment_id);
CREATE INDEX IF NOT EXISTS idx_collaboration_comment_replies_author_id ON collaboration_comment_replies(author_id);

CREATE INDEX IF NOT EXISTS idx_collaboration_invitations_session_id ON collaboration_invitations(session_id);
CREATE INDEX IF NOT EXISTS idx_collaboration_invitations_email ON collaboration_invitations(email);
CREATE INDEX IF NOT EXISTS idx_collaboration_invitations_token ON collaboration_invitations(invitation_token);
CREATE INDEX IF NOT EXISTS idx_collaboration_invitations_status ON collaboration_invitations(status);

CREATE INDEX IF NOT EXISTS idx_collaboration_canvas_objects_session_id ON collaboration_canvas_objects(session_id);
CREATE INDEX IF NOT EXISTS idx_collaboration_canvas_objects_object_id ON collaboration_canvas_objects(object_id);
CREATE INDEX IF NOT EXISTS idx_collaboration_canvas_objects_creator ON collaboration_canvas_objects(created_by);
CREATE INDEX IF NOT EXISTS idx_collaboration_canvas_objects_modified ON collaboration_canvas_objects(modified_at);

CREATE INDEX IF NOT EXISTS idx_collaboration_canvas_snapshots_session_id ON collaboration_canvas_snapshots(session_id);
CREATE INDEX IF NOT EXISTS idx_collaboration_canvas_snapshots_version ON collaboration_canvas_snapshots(version);
CREATE INDEX IF NOT EXISTS idx_collaboration_canvas_snapshots_created_at ON collaboration_canvas_snapshots(created_at);

-- Create functions for collaboration features

-- Function to get collaboration session with participants
CREATE OR REPLACE FUNCTION get_collaboration_session(p_session_id uuid)
RETURNS TABLE (
  session_id uuid,
  design_id uuid,
  room_id text,
  creator_id uuid,
  title text,
  description text,
  is_active boolean,
  is_public boolean,
  max_participants integer,
  session_timeout_minutes integer,
  created_at timestamp with time zone,
  updated_at timestamp with time zone,
  participant_count bigint,
  active_participant_count bigint
) AS $$
BEGIN
  RETURN QUERY
  SELECT 
    cs.id,
    cs.design_id,
    cs.room_id,
    cs.creator_id,
    cs.title,
    cs.description,
    cs.is_active,
    cs.is_public,
    cs.max_participants,
    cs.session_timeout_minutes,
    cs.created_at,
    cs.updated_at,
    COUNT(cp.id) as participant_count,
    COUNT(CASE WHEN cp.is_active THEN 1 END) as active_participant_count
  FROM collaboration_sessions cs
  LEFT JOIN collaboration_participants cp ON cs.id = cp.session_id
  WHERE cs.id = p_session_id
  GROUP BY cs.id, cs.design_id, cs.room_id, cs.creator_id, cs.title, cs.description, 
           cs.is_active, cs.is_public, cs.max_participants, cs.session_timeout_minutes, 
           cs.created_at, cs.updated_at;
END;
$$ LANGUAGE plpgsql;

-- Function to get active collaboration sessions for a user
CREATE OR REPLACE FUNCTION get_user_collaboration_sessions(p_user_id uuid)
RETURNS TABLE (
  session_id uuid,
  design_id uuid,
  room_id text,
  title text,
  role text,
  last_active timestamp with time zone,
  participant_count bigint,
  is_owner boolean
) AS $$
BEGIN
  RETURN QUERY
  SELECT 
    cs.id,
    cs.design_id,
    cs.room_id,
    cs.title,
    cp.role,
    cp.last_active,
    COUNT(cp2.id) as participant_count,
    (cs.creator_id = p_user_id) as is_owner
  FROM collaboration_sessions cs
  JOIN collaboration_participants cp ON cs.id = cp.session_id
  LEFT JOIN collaboration_participants cp2 ON cs.id = cp2.session_id
  WHERE cp.user_id = p_user_id 
    AND cs.is_active = true
    AND cp.is_active = true
  GROUP BY cs.id, cs.design_id, cs.room_id, cs.title, cp.role, cp.last_active, cs.creator_id
  ORDER BY cp.last_active DESC;
END;
$$ LANGUAGE plpgsql;

-- Function to update participant last active time
CREATE OR REPLACE FUNCTION update_participant_activity(p_session_id uuid, p_user_id uuid)
RETURNS void AS $$
BEGIN
  UPDATE collaboration_participants
  SET last_active = timezone('utc'::text, now())
  WHERE session_id = p_session_id AND user_id = p_user_id;
END;
$$ LANGUAGE plpgsql;

-- Function to clean up inactive sessions
CREATE OR REPLACE FUNCTION cleanup_inactive_sessions()
RETURNS void AS $$
BEGIN
  -- Mark sessions as inactive if they haven't had activity in the timeout period
  UPDATE collaboration_sessions
  SET is_active = false
  WHERE is_active = true
    AND id IN (
      SELECT cs.id
      FROM collaboration_sessions cs
      LEFT JOIN collaboration_participants cp ON cs.id = cp.session_id
      WHERE cp.last_active < (now() - INTERVAL '1 minute' * cs.session_timeout_minutes)
         OR cp.last_active IS NULL
    );

  -- Mark participants as inactive
  UPDATE collaboration_participants
  SET is_active = false
  WHERE is_active = true
    AND last_active < (now() - INTERVAL '5 minutes');
END;
$$ LANGUAGE plpgsql;

-- Enable RLS on all collaboration tables
ALTER TABLE collaboration_sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE collaboration_participants ENABLE ROW LEVEL SECURITY;
ALTER TABLE collaboration_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE collaboration_activities ENABLE ROW LEVEL SECURITY;
ALTER TABLE collaboration_comments ENABLE ROW LEVEL SECURITY;
ALTER TABLE collaboration_comment_replies ENABLE ROW LEVEL SECURITY;
ALTER TABLE collaboration_invitations ENABLE ROW LEVEL SECURITY;
ALTER TABLE collaboration_canvas_objects ENABLE ROW LEVEL SECURITY;
ALTER TABLE collaboration_canvas_snapshots ENABLE ROW LEVEL SECURITY;

-- Create RLS policies for collaboration_sessions
CREATE POLICY "Users can view sessions they participate in" ON collaboration_sessions
  FOR SELECT USING (
    auth.uid() = creator_id OR
    auth.uid() IN (
      SELECT user_id FROM collaboration_participants 
      WHERE session_id = collaboration_sessions.id
    ) OR
    is_public = true
  );

CREATE POLICY "Users can create sessions" ON collaboration_sessions
  FOR INSERT WITH CHECK (auth.uid() = creator_id);

CREATE POLICY "Session creators can update sessions" ON collaboration_sessions
  FOR UPDATE USING (auth.uid() = creator_id);

CREATE POLICY "Session creators can delete sessions" ON collaboration_sessions
  FOR DELETE USING (auth.uid() = creator_id);

-- Create RLS policies for collaboration_participants
CREATE POLICY "Users can view participants in their sessions" ON collaboration_participants
  FOR SELECT USING (
    auth.uid() = user_id OR
    auth.uid() IN (
      SELECT user_id FROM collaboration_participants cp2
      WHERE cp2.session_id = collaboration_participants.session_id
    )
  );

CREATE POLICY "Users can join sessions" ON collaboration_participants
  FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own participation" ON collaboration_participants
  FOR UPDATE USING (auth.uid() = user_id);

CREATE POLICY "Session owners can manage participants" ON collaboration_participants
  FOR ALL USING (
    auth.uid() IN (
      SELECT creator_id FROM collaboration_sessions
      WHERE id = collaboration_participants.session_id
    )
  );

-- Create RLS policies for collaboration_settings
CREATE POLICY "Users can view settings for their designs" ON collaboration_settings
  FOR SELECT USING (
    auth.uid() IN (
      SELECT creator_id FROM collaboration_sessions
      WHERE design_id = collaboration_settings.design_id
    )
  );

CREATE POLICY "Users can manage settings for their designs" ON collaboration_settings
  FOR ALL USING (
    auth.uid() IN (
      SELECT creator_id FROM collaboration_sessions
      WHERE design_id = collaboration_settings.design_id
    )
  );

-- Create RLS policies for collaboration_activities
CREATE POLICY "Users can view activities in their sessions" ON collaboration_activities
  FOR SELECT USING (
    auth.uid() = user_id OR
    auth.uid() IN (
      SELECT user_id FROM collaboration_participants
      WHERE session_id = collaboration_activities.session_id
    )
  );

CREATE POLICY "Users can create activities" ON collaboration_activities
  FOR INSERT WITH CHECK (auth.uid() = user_id);

-- Create RLS policies for collaboration_comments
CREATE POLICY "Users can view comments in their sessions" ON collaboration_comments
  FOR SELECT USING (
    auth.uid() = author_id OR
    auth.uid() IN (
      SELECT user_id FROM collaboration_participants
      WHERE session_id = collaboration_comments.session_id
    )
  );

CREATE POLICY "Users can create comments" ON collaboration_comments
  FOR INSERT WITH CHECK (auth.uid() = author_id);

CREATE POLICY "Authors can update their comments" ON collaboration_comments
  FOR UPDATE USING (auth.uid() = author_id);

-- Create RLS policies for collaboration_comment_replies
CREATE POLICY "Users can view replies to comments they can see" ON collaboration_comment_replies
  FOR SELECT USING (
    auth.uid() = author_id OR
    auth.uid() IN (
      SELECT user_id FROM collaboration_participants cp
      JOIN collaboration_comments cc ON cp.session_id = cc.session_id
      WHERE cc.id = collaboration_comment_replies.comment_id
    )
  );

CREATE POLICY "Users can create replies" ON collaboration_comment_replies
  FOR INSERT WITH CHECK (auth.uid() = author_id);

-- Create RLS policies for collaboration_invitations
CREATE POLICY "Users can view invitations they sent or received" ON collaboration_invitations
  FOR SELECT USING (
    auth.uid() = inviter_id OR
    auth.email() = email
  );

CREATE POLICY "Users can create invitations" ON collaboration_invitations
  FOR INSERT WITH CHECK (auth.uid() = inviter_id);

CREATE POLICY "Inviters can update their invitations" ON collaboration_invitations
  FOR UPDATE USING (auth.uid() = inviter_id);

-- Create RLS policies for collaboration_canvas_objects
CREATE POLICY "Users can view objects in their sessions" ON collaboration_canvas_objects
  FOR SELECT USING (
    auth.uid() = created_by OR
    auth.uid() IN (
      SELECT user_id FROM collaboration_participants
      WHERE session_id = collaboration_canvas_objects.session_id
    )
  );

CREATE POLICY "Users can create objects" ON collaboration_canvas_objects
  FOR INSERT WITH CHECK (auth.uid() = created_by);

CREATE POLICY "Users can update objects they created" ON collaboration_canvas_objects
  FOR UPDATE USING (auth.uid() = created_by OR auth.uid() = modified_by);

CREATE POLICY "Users can delete objects they created" ON collaboration_canvas_objects
  FOR DELETE USING (auth.uid() = created_by);

-- Create RLS policies for collaboration_canvas_snapshots
CREATE POLICY "Users can view snapshots in their sessions" ON collaboration_canvas_snapshots
  FOR SELECT USING (
    auth.uid() = created_by OR
    auth.uid() IN (
      SELECT user_id FROM collaboration_participants
      WHERE session_id = collaboration_canvas_snapshots.session_id
    )
  );

CREATE POLICY "Users can create snapshots" ON collaboration_canvas_snapshots
  FOR INSERT WITH CHECK (auth.uid() = created_by);

-- Create triggers to update timestamps
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = timezone('utc'::text, now());
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER update_collaboration_sessions_updated_at
  BEFORE UPDATE ON collaboration_sessions
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_collaboration_settings_updated_at
  BEFORE UPDATE ON collaboration_settings
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_collaboration_comments_updated_at
  BEFORE UPDATE ON collaboration_comments
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- Grant permissions to authenticated users
GRANT ALL ON collaboration_sessions TO authenticated;
GRANT ALL ON collaboration_participants TO authenticated;
GRANT ALL ON collaboration_settings TO authenticated;
GRANT ALL ON collaboration_activities TO authenticated;
GRANT ALL ON collaboration_comments TO authenticated;
GRANT ALL ON collaboration_comment_replies TO authenticated;
GRANT ALL ON collaboration_invitations TO authenticated;
GRANT ALL ON collaboration_canvas_objects TO authenticated;
GRANT ALL ON collaboration_canvas_snapshots TO authenticated;