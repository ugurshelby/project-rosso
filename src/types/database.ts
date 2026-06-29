export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "14.5"
  }
  public: {
    Tables: {
      artist_genres: {
        Row: {
          artist_name: string
          fetched_at: string
          genres: string[]
          id: string
          spotify_artist_id: string | null
        }
        Insert: {
          artist_name: string
          fetched_at?: string
          genres?: string[]
          id?: string
          spotify_artist_id?: string | null
        }
        Update: {
          artist_name?: string
          fetched_at?: string
          genres?: string[]
          id?: string
          spotify_artist_id?: string | null
        }
        Relationships: []
      }
      auto_playlist_rules: {
        Row: {
          created_at: string
          enabled: boolean
          id: string
          last_run_at: string | null
          name_format: string
          rule_type: string
          target_platforms: string[]
          track_count: number
          user_id: string
        }
        Insert: {
          created_at?: string
          enabled?: boolean
          id?: string
          last_run_at?: string | null
          name_format?: string
          rule_type: string
          target_platforms?: string[]
          track_count?: number
          user_id: string
        }
        Update: {
          created_at?: string
          enabled?: boolean
          id?: string
          last_run_at?: string | null
          name_format?: string
          rule_type?: string
          target_platforms?: string[]
          track_count?: number
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "auto_playlist_rules_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "user_profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      auto_playlist_runs: {
        Row: {
          error_message: string | null
          generated_playlist_id: string | null
          id: string
          platform: string
          ran_at: string
          rule_id: string
          status: string
          track_count: number
        }
        Insert: {
          error_message?: string | null
          generated_playlist_id?: string | null
          id?: string
          platform: string
          ran_at?: string
          rule_id: string
          status?: string
          track_count?: number
        }
        Update: {
          error_message?: string | null
          generated_playlist_id?: string | null
          id?: string
          platform?: string
          ran_at?: string
          rule_id?: string
          status?: string
          track_count?: number
        }
        Relationships: [
          {
            foreignKeyName: "auto_playlist_runs_rule_id_fkey"
            columns: ["rule_id"]
            isOneToOne: false
            referencedRelation: "auto_playlist_rules"
            referencedColumns: ["id"]
          },
        ]
      }
      export_jobs: {
        Row: {
          completed_at: string | null
          created_at: string | null
          error_count: number | null
          error_message: string | null
          file_name: string | null
          file_path: string | null
          file_size: number | null
          genre_pending: boolean
          id: string
          matched_events: number | null
          period_end: string | null
          period_start: string | null
          pipeline_step: string | null
          processed_events: number | null
          skipped_events: number | null
          started_at: string | null
          status: string
          total_events: number | null
          updated_at: string | null
          user_id: string
        }
        Insert: {
          completed_at?: string | null
          created_at?: string | null
          error_count?: number | null
          error_message?: string | null
          file_name?: string | null
          file_path?: string | null
          file_size?: number | null
          genre_pending?: boolean
          id?: string
          matched_events?: number | null
          period_end?: string | null
          period_start?: string | null
          pipeline_step?: string | null
          processed_events?: number | null
          skipped_events?: number | null
          started_at?: string | null
          status?: string
          total_events?: number | null
          updated_at?: string | null
          user_id: string
        }
        Update: {
          completed_at?: string | null
          created_at?: string | null
          error_count?: number | null
          error_message?: string | null
          file_name?: string | null
          file_path?: string | null
          file_size?: number | null
          genre_pending?: boolean
          id?: string
          matched_events?: number | null
          period_end?: string | null
          period_start?: string | null
          pipeline_step?: string | null
          processed_events?: number | null
          skipped_events?: number | null
          started_at?: string | null
          status?: string
          total_events?: number | null
          updated_at?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "export_jobs_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "user_profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      migration_jobs: {
        Row: {
          completed_at: string | null
          created_at: string
          error_message: string | null
          id: string
          matched: number
          playlist_id: string | null
          source: string
          started_at: string | null
          status: string
          target: string
          total: number
          unmatched: Json | null
          user_id: string
        }
        Insert: {
          completed_at?: string | null
          created_at?: string
          error_message?: string | null
          id?: string
          matched?: number
          playlist_id?: string | null
          source: string
          started_at?: string | null
          status?: string
          target: string
          total?: number
          unmatched?: Json | null
          user_id: string
        }
        Update: {
          completed_at?: string | null
          created_at?: string
          error_message?: string | null
          id?: string
          matched?: number
          playlist_id?: string | null
          source?: string
          started_at?: string | null
          status?: string
          target?: string
          total?: number
          unmatched?: Json | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "migration_jobs_playlist_id_fkey"
            columns: ["playlist_id"]
            isOneToOne: false
            referencedRelation: "playlists"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "migration_jobs_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "user_profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      pipeline_events: {
        Row: {
          completed_at: string | null
          counts: Json | null
          created_at: string
          duration_ms: number | null
          error: string | null
          id: string
          job_id: string
          started_at: string | null
          status: string
          step: string
          user_id: string
        }
        Insert: {
          completed_at?: string | null
          counts?: Json | null
          created_at?: string
          duration_ms?: number | null
          error?: string | null
          id?: string
          job_id: string
          started_at?: string | null
          status: string
          step: string
          user_id: string
        }
        Update: {
          completed_at?: string | null
          counts?: Json | null
          created_at?: string
          duration_ms?: number | null
          error?: string | null
          id?: string
          job_id?: string
          started_at?: string | null
          status?: string
          step?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "pipeline_events_job_id_fkey"
            columns: ["job_id"]
            isOneToOne: false
            referencedRelation: "export_jobs"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "pipeline_events_job_id_fkey"
            columns: ["job_id"]
            isOneToOne: false
            referencedRelation: "job_pipeline_summary"
            referencedColumns: ["job_id"]
          },
        ]
      }
      platform_connections: {
        Row: {
          access_token: string | null
          apple_reauth_required: boolean
          connected_at: string | null
          export_covers_from: string | null
          export_covers_until: string | null
          export_imported: boolean | null
          export_imported_at: string | null
          id: string
          is_active: boolean | null
          last_synced_at: string | null
          music_user_token: string | null
          platform: string
          refresh_token: string | null
          storefront: string | null
          subscription_active: boolean | null
          token_expires: string | null
          user_id: string
        }
        Insert: {
          access_token?: string | null
          apple_reauth_required?: boolean
          connected_at?: string | null
          export_covers_from?: string | null
          export_covers_until?: string | null
          export_imported?: boolean | null
          export_imported_at?: string | null
          id?: string
          is_active?: boolean | null
          last_synced_at?: string | null
          music_user_token?: string | null
          platform: string
          refresh_token?: string | null
          storefront?: string | null
          subscription_active?: boolean | null
          token_expires?: string | null
          user_id: string
        }
        Update: {
          access_token?: string | null
          apple_reauth_required?: boolean
          connected_at?: string | null
          export_covers_from?: string | null
          export_covers_until?: string | null
          export_imported?: boolean | null
          export_imported_at?: string | null
          id?: string
          is_active?: boolean | null
          last_synced_at?: string | null
          music_user_token?: string | null
          platform?: string
          refresh_token?: string | null
          storefront?: string | null
          subscription_active?: boolean | null
          token_expires?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "platform_connections_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "user_profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      play_events: {
        Row: {
          audiobook_title: string | null
          audiobook_uri: string | null
          conn_country: string | null
          content_type: string
          episode_name: string | null
          episode_show_name: string | null
          id: string
          incognito_mode: boolean | null
          ms_played: number
          offline: boolean | null
          platform: string
          played_at: string
          raw_artist_name: string | null
          raw_track_name: string | null
          reason_end: string | null
          reason_start: string | null
          shuffle: boolean | null
          skipped: boolean | null
          source: string
          spotify_episode_uri: string | null
          spotify_track_uri: string | null
          track_id: string | null
          user_id: string
        }
        Insert: {
          audiobook_title?: string | null
          audiobook_uri?: string | null
          conn_country?: string | null
          content_type?: string
          episode_name?: string | null
          episode_show_name?: string | null
          id?: string
          incognito_mode?: boolean | null
          ms_played: number
          offline?: boolean | null
          platform: string
          played_at: string
          raw_artist_name?: string | null
          raw_track_name?: string | null
          reason_end?: string | null
          reason_start?: string | null
          shuffle?: boolean | null
          skipped?: boolean | null
          source: string
          spotify_episode_uri?: string | null
          spotify_track_uri?: string | null
          track_id?: string | null
          user_id: string
        }
        Update: {
          audiobook_title?: string | null
          audiobook_uri?: string | null
          conn_country?: string | null
          content_type?: string
          episode_name?: string | null
          episode_show_name?: string | null
          id?: string
          incognito_mode?: boolean | null
          ms_played?: number
          offline?: boolean | null
          platform?: string
          played_at?: string
          raw_artist_name?: string | null
          raw_track_name?: string | null
          reason_end?: string | null
          reason_start?: string | null
          shuffle?: boolean | null
          skipped?: boolean | null
          source?: string
          spotify_episode_uri?: string | null
          spotify_track_uri?: string | null
          track_id?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "play_events_track_id_fkey"
            columns: ["track_id"]
            isOneToOne: false
            referencedRelation: "tracks"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "play_events_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "user_profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      playlist_tracks: {
        Row: {
          added_at: string | null
          playlist_id: string
          position: number
          track_id: string
        }
        Insert: {
          added_at?: string | null
          playlist_id: string
          position: number
          track_id: string
        }
        Update: {
          added_at?: string | null
          playlist_id?: string
          position?: number
          track_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "playlist_tracks_playlist_id_fkey"
            columns: ["playlist_id"]
            isOneToOne: false
            referencedRelation: "playlists"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "playlist_tracks_track_id_fkey"
            columns: ["track_id"]
            isOneToOne: false
            referencedRelation: "tracks"
            referencedColumns: ["id"]
          },
        ]
      }
      playlists: {
        Row: {
          cover_url: string | null
          created_at: string | null
          description: string | null
          id: string
          is_public: boolean | null
          name: string
          platform: string
          platform_id: string | null
          snapshot_id: string | null
          synced_at: string | null
          track_count: number | null
          updated_at: string | null
          user_id: string
        }
        Insert: {
          cover_url?: string | null
          created_at?: string | null
          description?: string | null
          id?: string
          is_public?: boolean | null
          name: string
          platform: string
          platform_id?: string | null
          snapshot_id?: string | null
          synced_at?: string | null
          track_count?: number | null
          updated_at?: string | null
          user_id: string
        }
        Update: {
          cover_url?: string | null
          created_at?: string | null
          description?: string | null
          id?: string
          is_public?: boolean | null
          name?: string
          platform?: string
          platform_id?: string | null
          snapshot_id?: string | null
          synced_at?: string | null
          track_count?: number | null
          updated_at?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "playlists_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "user_profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      sync_rules: {
        Row: {
          conflict_policy: string
          created_at: string
          enabled: boolean
          id: string
          last_synced_at: string | null
          playlist_id: string
          target_platforms: string[]
          user_id: string
        }
        Insert: {
          conflict_policy?: string
          created_at?: string
          enabled?: boolean
          id?: string
          last_synced_at?: string | null
          playlist_id: string
          target_platforms?: string[]
          user_id: string
        }
        Update: {
          conflict_policy?: string
          created_at?: string
          enabled?: boolean
          id?: string
          last_synced_at?: string | null
          playlist_id?: string
          target_platforms?: string[]
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "sync_rules_playlist_id_fkey"
            columns: ["playlist_id"]
            isOneToOne: false
            referencedRelation: "playlists"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "sync_rules_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "user_profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      sync_runs: {
        Row: {
          added: number
          errors: number
          id: string
          ran_at: string
          removed: number
          rule_id: string
          skipped_removals: number
          status: string
        }
        Insert: {
          added?: number
          errors?: number
          id?: string
          ran_at?: string
          removed?: number
          rule_id: string
          skipped_removals?: number
          status?: string
        }
        Update: {
          added?: number
          errors?: number
          id?: string
          ran_at?: string
          removed?: number
          rule_id?: string
          skipped_removals?: number
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "sync_runs_rule_id_fkey"
            columns: ["rule_id"]
            isOneToOne: false
            referencedRelation: "sync_rules"
            referencedColumns: ["id"]
          },
        ]
      }
      system_logs: {
        Row: {
          created_at: string
          error_code: string | null
          error_message: string | null
          id: string
          metadata: Json | null
          operation: string
          platform: string | null
          related_id: string | null
          severity: string
          user_id: string | null
        }
        Insert: {
          created_at?: string
          error_code?: string | null
          error_message?: string | null
          id?: string
          metadata?: Json | null
          operation: string
          platform?: string | null
          related_id?: string | null
          severity?: string
          user_id?: string | null
        }
        Update: {
          created_at?: string
          error_code?: string | null
          error_message?: string | null
          id?: string
          metadata?: Json | null
          operation?: string
          platform?: string | null
          related_id?: string | null
          severity?: string
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "system_logs_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "user_profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      tracks: {
        Row: {
          album: string | null
          apple_id: string | null
          artists: string[]
          created_at: string | null
          duration_ms: number | null
          genres: string[] | null
          id: string
          isrc: string | null
          release_year: number | null
          spotify_id: string | null
          title: string
          updated_at: string | null
          yt_video_id: string | null
        }
        Insert: {
          album?: string | null
          apple_id?: string | null
          artists: string[]
          created_at?: string | null
          duration_ms?: number | null
          genres?: string[] | null
          id?: string
          isrc?: string | null
          release_year?: number | null
          spotify_id?: string | null
          title: string
          updated_at?: string | null
          yt_video_id?: string | null
        }
        Update: {
          album?: string | null
          apple_id?: string | null
          artists?: string[]
          created_at?: string | null
          duration_ms?: number | null
          genres?: string[] | null
          id?: string
          isrc?: string | null
          release_year?: number | null
          spotify_id?: string | null
          title?: string
          updated_at?: string | null
          yt_video_id?: string | null
        }
        Relationships: []
      }
      user_preferences: {
        Row: {
          collaborative_sync: boolean
          include_incognito: boolean
          updated_at: string
          user_id: string
        }
        Insert: {
          collaborative_sync?: boolean
          include_incognito?: boolean
          updated_at?: string
          user_id: string
        }
        Update: {
          collaborative_sync?: boolean
          include_incognito?: boolean
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "user_preferences_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: true
            referencedRelation: "user_profiles"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      daily_listening_stats: {
        Row: {
          content_type: string | null
          play_count: number | null
          play_date: string | null
          skip_count: number | null
          total_ms: number | null
          user_id: string | null
        }
        Relationships: [
          {
            foreignKeyName: "play_events_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "user_profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      job_pipeline_summary: {
        Row: {
          current_step: string | null
          job_completed_at: string | null
          job_created_at: string | null
          job_id: string | null
          job_status: string | null
          matched_events: number | null
          processed_events: number | null
          steps: Json | null
          total_events: number | null
          user_id: string | null
        }
        Relationships: [
          {
            foreignKeyName: "export_jobs_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "user_profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      user_profiles: {
        Row: {
          avatar_url: string | null
          created_at: string | null
          display_name: string | null
          email: string | null
          id: string | null
        }
        Insert: {
          avatar_url?: never
          created_at?: string | null
          display_name?: never
          email?: string | null
          id?: string | null
        }
        Update: {
          avatar_url?: never
          created_at?: string | null
          display_name?: never
          email?: string | null
          id?: string | null
        }
        Relationships: []
      }
    }
    Functions: {
      backfill_play_events_track_ids: {
        Args: { p_user_id: string }
        Returns: number
      }
      cleanup_old_export_jobs: {
        Args: { older_than_days?: number }
        Returns: number
      }
      export_queue_delete: { Args: { message_id: number }; Returns: boolean }
      export_queue_read: {
        Args: { vt?: number }
        Returns: {
          message: Json
          msg_id: number
        }[]
      }
      export_queue_send: { Args: { payload: Json }; Returns: number }
      get_top_tracks_for_rule: {
        Args: {
          p_from: string
          p_hour_from?: number
          p_hour_to?: number
          p_limit?: number
          p_min_plays?: number
          p_skipped?: boolean
          p_to: string
          p_user_id: string
        }
        Returns: {
          play_count: number
          raw_artist_name: string
          raw_track_name: string
          track_id: string
        }[]
      }
      insert_tracks_from_play_events: {
        Args: { p_user_id: string }
        Returns: number
      }
      match_play_events_to_tracks: {
        Args: { p_user_id: string }
        Returns: number
      }
      metadata_queue_delete: { Args: { message_id: number }; Returns: boolean }
      metadata_queue_read: {
        Args: { vt?: number }
        Returns: {
          message: Json
          msg_id: number
        }[]
      }
      metadata_queue_send: { Args: { payload?: Json }; Returns: undefined }
      pipeline_step_update: {
        Args: {
          p_counts?: Json
          p_error?: string
          p_job_id: string
          p_started_at?: string
          p_status: string
          p_step: string
          p_user_id: string
        }
        Returns: string
      }
      show_limit: { Args: never; Returns: number }
      show_trgm: { Args: { "": string }; Returns: string[] }
      recap_listening_summary: {
        Args: { p_user_id: string; p_from?: string | null; p_to?: string | null }
        Returns: { total_ms: number; total_tracks: number; total_artists: number }[]
      }
      recap_hourly_pattern: {
        Args: { p_user_id: string; p_from?: string | null; p_to?: string | null }
        Returns: { hour: number; play_count: number; total_ms: number }[]
      }
      recap_platform_breakdown: {
        Args: { p_user_id: string; p_from?: string | null; p_to?: string | null }
        Returns: { source: string; play_count: number; percentage: number }[]
      }
      recap_top_tracks: {
        Args: { p_user_id: string; p_from?: string | null; p_to?: string | null; p_limit?: number }
        Returns: {
          track_id: string | null
          raw_track_name: string | null
          raw_artist_name: string | null
          play_count: number
          total_ms: number
          skip_count: number
        }[]
      }
      recap_top_artists: {
        Args: { p_user_id: string; p_from?: string | null; p_to?: string | null; p_limit?: number }
        Returns: { artist_name: string; play_count: number; total_ms: number }[]
      }
    }
    Enums: {
      [_ in never]: never
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] &
        DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] &
        DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R
      }
      ? R
      : never
    : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I
      }
      ? I
      : never
    : never

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U
      }
      ? U
      : never
    : never

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  public: {
    Enums: {},
  },
} as const

// ─── Convenience types ────────────────────────────────────────────────────────

export type Platform = 'spotify' | 'apple_music' | 'yt_music'
export type ContentType = 'music' | 'podcast' | 'audiobook' | 'unknown'
export type ExportJobStatus = 'queued' | 'processing' | 'completed' | 'failed'
export type Source = 'spotify_export' | 'api_realtime'

export type PlatformConnection = Database['public']['Tables']['platform_connections']['Row']
export type Track = Database['public']['Tables']['tracks']['Row']
export type Playlist = Database['public']['Tables']['playlists']['Row']
export type ExportJob = Database['public']['Tables']['export_jobs']['Row']
export type MigrationJob = Database['public']['Tables']['migration_jobs']['Row']
export type SyncRule = Database['public']['Tables']['sync_rules']['Row']
export type PipelineEvent = Database['public']['Tables']['pipeline_events']['Row']
