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
          id: string
          matched_events: number | null
          period_end: string | null
          period_start: string | null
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
          id?: string
          matched_events?: number | null
          period_end?: string | null
          period_start?: string | null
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
          id?: string
          matched_events?: number | null
          period_end?: string | null
          period_start?: string | null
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
      metadata_queue_send: { Args: { payload?: Json }; Returns: undefined }
      show_limit: { Args: never; Returns: number }
      show_trgm: { Args: { "": string }; Returns: string[] }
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

// ── Rosso yardımcı tipleri (elle korunur — db:types sonrası eklenir) ──
export type Platform = 'spotify' | 'apple_music' | 'yt_music'
export type ContentType = 'music' | 'podcast' | 'audiobook' | 'unknown'
export type ExportJobStatus = 'queued' | 'processing' | 'completed' | 'failed'
export type Source = 'spotify_export' | 'api_realtime'

export type PlatformConnection = Database['public']['Tables']['platform_connections']['Row']
export type Track = Database['public']['Tables']['tracks']['Row']
export type Playlist = Database['public']['Tables']['playlists']['Row']
export type PlayEvent = Database['public']['Tables']['play_events']['Row']
export type ExportJob = Database['public']['Tables']['export_jobs']['Row']
export type MigrationJob = Database['public']['Tables']['migration_jobs']['Row']
export type SyncRule = Database['public']['Tables']['sync_rules']['Row']
export type SyncRun = Database['public']['Tables']['sync_runs']['Row']
export type AutoPlaylistRule = Database['public']['Tables']['auto_playlist_rules']['Row']
export type AutoPlaylistRun = Database['public']['Tables']['auto_playlist_runs']['Row']
export type UserPreferences = Database['public']['Tables']['user_preferences']['Row']
