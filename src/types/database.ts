export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

/** Desteklenen müzik platformları (domain tipi — generated değil). */
export type Platform = 'spotify' | 'apple_music' | 'yt_music'

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "14.5"
  }
  graphql_public: {
    Tables: {
      [_ in never]: never
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      graphql: {
        Args: {
          extensions?: Json
          operationName?: string
          query?: string
          variables?: Json
        }
        Returns: Json
      }
    }
    Enums: {
      [_ in never]: never
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
  public: {
    Tables: {
      api_cooldowns: {
        Row: {
          blocked_until: string | null
          hit_count: number
          provider: string
          reason: string | null
          updated_at: string
        }
        Insert: {
          blocked_until?: string | null
          hit_count?: number
          provider: string
          reason?: string | null
          updated_at?: string
        }
        Update: {
          blocked_until?: string | null
          hit_count?: number
          provider?: string
          reason?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      artists: {
        Row: {
          created_at: string | null
          genre_data: Json | null
          genre_lookup_failed_at: string | null
          genre_source: string | null
          genres: string[] | null
          id: string
          name: string
          name_normalized: string
          refreshed_at: string | null
          updated_at: string | null
        }
        Insert: {
          created_at?: string | null
          genre_data?: Json | null
          genre_lookup_failed_at?: string | null
          genre_source?: string | null
          genres?: string[] | null
          id?: string
          name: string
          name_normalized: string
          refreshed_at?: string | null
          updated_at?: string | null
        }
        Update: {
          created_at?: string | null
          genre_data?: Json | null
          genre_lookup_failed_at?: string | null
          genre_source?: string | null
          genres?: string[] | null
          id?: string
          name?: string
          name_normalized?: string
          refreshed_at?: string | null
          updated_at?: string | null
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
        Relationships: []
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
      car_sessions: {
        Row: {
          connected_at: string
          disconnected_at: string | null
          duration_seconds: number | null
          id: string
          import_job_id: string | null
          user_id: string
        }
        Insert: {
          connected_at: string
          disconnected_at?: string | null
          duration_seconds?: number | null
          id?: string
          import_job_id?: string | null
          user_id: string
        }
        Update: {
          connected_at?: string
          disconnected_at?: string | null
          duration_seconds?: number | null
          id?: string
          import_job_id?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "car_sessions_import_job_id_fkey"
            columns: ["import_job_id"]
            isOneToOne: false
            referencedRelation: "export_jobs"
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
          export_type: string | null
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
          recovery_queued_at: string | null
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
          export_type?: string | null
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
          recovery_queued_at?: string | null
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
          export_type?: string | null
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
          recovery_queued_at?: string | null
          skipped_events?: number | null
          started_at?: string | null
          status?: string
          total_events?: number | null
          updated_at?: string | null
          user_id?: string
        }
        Relationships: []
      }
      liked_songs_events: {
        Row: {
          event_type: string
          external_id: string | null
          id: string
          import_job_id: string | null
          occurred_at: string
          platform: string
          spotify_uri: string | null
          user_id: string
        }
        Insert: {
          event_type: string
          external_id?: string | null
          id?: string
          import_job_id?: string | null
          occurred_at: string
          platform?: string
          spotify_uri?: string | null
          user_id: string
        }
        Update: {
          event_type?: string
          external_id?: string | null
          id?: string
          import_job_id?: string | null
          occurred_at?: string
          platform?: string
          spotify_uri?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "liked_songs_events_import_job_id_fkey"
            columns: ["import_job_id"]
            isOneToOne: false
            referencedRelation: "export_jobs"
            referencedColumns: ["id"]
          },
        ]
      }
      migration_jobs: {
        Row: {
          completed_at: string | null
          created_at: string
          debug_log: Json | null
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
          debug_log?: Json | null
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
          debug_log?: Json | null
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
        ]
      }
      pipeline_runs: {
        Row: {
          created_at: string
          error: string | null
          id: string
          job_id: string | null
          outcome: string
          run_type: string
          stats: Json | null
        }
        Insert: {
          created_at?: string
          error?: string | null
          id?: string
          job_id?: string | null
          outcome: string
          run_type: string
          stats?: Json | null
        }
        Update: {
          created_at?: string
          error?: string | null
          id?: string
          job_id?: string | null
          outcome?: string
          run_type?: string
          stats?: Json | null
        }
        Relationships: [
          {
            foreignKeyName: "pipeline_runs_job_id_fkey"
            columns: ["job_id"]
            isOneToOne: false
            referencedRelation: "export_jobs"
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
          last_recently_played_sync_at: string | null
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
          last_recently_played_sync_at?: string | null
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
          last_recently_played_sync_at?: string | null
          last_synced_at?: string | null
          music_user_token?: string | null
          platform?: string
          refresh_token?: string | null
          storefront?: string | null
          subscription_active?: boolean | null
          token_expires?: string | null
          user_id?: string
        }
        Relationships: []
      }
      play_events: {
        Row: {
          conn_country: string | null
          id: string
          incognito_mode: boolean | null
          ms_played: number
          offline: boolean | null
          platform: string
          played_at: string
          reason_end: string | null
          reason_start: string | null
          shuffle: boolean | null
          skipped: boolean | null
          source: string
          track_id: string
          user_id: string
        }
        Insert: {
          conn_country?: string | null
          id?: string
          incognito_mode?: boolean | null
          ms_played: number
          offline?: boolean | null
          platform?: string
          played_at: string
          reason_end?: string | null
          reason_start?: string | null
          shuffle?: boolean | null
          skipped?: boolean | null
          source?: string
          track_id: string
          user_id: string
        }
        Update: {
          conn_country?: string | null
          id?: string
          incognito_mode?: boolean | null
          ms_played?: number
          offline?: boolean | null
          platform?: string
          played_at?: string
          reason_end?: string | null
          reason_start?: string | null
          shuffle?: boolean | null
          skipped?: boolean | null
          source?: string
          track_id?: string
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
        ]
      }
      playlist_track_events: {
        Row: {
          added_at: string
          id: string
          import_job_id: string | null
          platform: string | null
          playlist_uri: string
          track_uri: string
          user_id: string
        }
        Insert: {
          added_at: string
          id?: string
          import_job_id?: string | null
          platform?: string | null
          playlist_uri: string
          track_uri: string
          user_id: string
        }
        Update: {
          added_at?: string
          id?: string
          import_job_id?: string | null
          platform?: string | null
          playlist_uri?: string
          track_uri?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "playlist_track_events_import_job_id_fkey"
            columns: ["import_job_id"]
            isOneToOne: false
            referencedRelation: "export_jobs"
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
        Relationships: []
      }
      podcast_events: {
        Row: {
          audiobook_title: string | null
          audiobook_uri: string | null
          content_type: string
          episode_name: string | null
          episode_show_name: string | null
          id: string
          ms_played: number
          offline: boolean | null
          platform: string
          played_at: string
          skipped: boolean | null
          source: string
          spotify_episode_uri: string | null
          user_id: string
        }
        Insert: {
          audiobook_title?: string | null
          audiobook_uri?: string | null
          content_type?: string
          episode_name?: string | null
          episode_show_name?: string | null
          id?: string
          ms_played: number
          offline?: boolean | null
          platform?: string
          played_at: string
          skipped?: boolean | null
          source?: string
          spotify_episode_uri?: string | null
          user_id: string
        }
        Update: {
          audiobook_title?: string | null
          audiobook_uri?: string | null
          content_type?: string
          episode_name?: string | null
          episode_show_name?: string | null
          id?: string
          ms_played?: number
          offline?: boolean | null
          platform?: string
          played_at?: string
          skipped?: boolean | null
          source?: string
          spotify_episode_uri?: string | null
          user_id?: string
        }
        Relationships: []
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
          context: Json | null
          created_at: string | null
          id: string
          level: string
          message: string
        }
        Insert: {
          context?: Json | null
          created_at?: string | null
          id?: string
          level: string
          message: string
        }
        Update: {
          context?: Json | null
          created_at?: string | null
          id?: string
          level?: string
          message?: string
        }
        Relationships: []
      }
      tracks: {
        Row: {
          album: string | null
          apple_id: string | null
          artists: string[]
          created_at: string | null
          duration_ms: number | null
          genre_data: Json | null
          genre_lookup_failed_at: string | null
          genre_pending_reason: string | null
          genre_source: string | null
          genres: string[] | null
          id: string
          isrc: string | null
          isrc_lookup_failed_at: string | null
          release_year: number | null
          spotify_artist_ids: string[] | null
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
          genre_data?: Json | null
          genre_lookup_failed_at?: string | null
          genre_pending_reason?: string | null
          genre_source?: string | null
          genres?: string[] | null
          id?: string
          isrc?: string | null
          isrc_lookup_failed_at?: string | null
          release_year?: number | null
          spotify_artist_ids?: string[] | null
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
          genre_data?: Json | null
          genre_lookup_failed_at?: string | null
          genre_pending_reason?: string | null
          genre_source?: string | null
          genres?: string[] | null
          id?: string
          isrc?: string | null
          isrc_lookup_failed_at?: string | null
          release_year?: number | null
          spotify_artist_ids?: string[] | null
          spotify_id?: string | null
          title?: string
          updated_at?: string | null
          yt_video_id?: string | null
        }
        Relationships: []
      }
      user_export_signals: {
        Row: {
          export_job_id: string | null
          id: string
          imported_at: string | null
          signal_data: Json
          signal_source: string
          user_id: string
        }
        Insert: {
          export_job_id?: string | null
          id?: string
          imported_at?: string | null
          signal_data: Json
          signal_source: string
          user_id: string
        }
        Update: {
          export_job_id?: string | null
          id?: string
          imported_at?: string | null
          signal_data?: Json
          signal_source?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "user_export_signals_export_job_id_fkey"
            columns: ["export_job_id"]
            isOneToOne: false
            referencedRelation: "export_jobs"
            referencedColumns: ["id"]
          },
        ]
      }
      user_genre_vectors: {
        Row: {
          computed_at: string
          contributing_tracks: number
          dominant_genre: string | null
          updated_at: string
          user_id: string
          vector: Json
        }
        Insert: {
          computed_at?: string
          contributing_tracks?: number
          dominant_genre?: string | null
          updated_at?: string
          user_id: string
          vector?: Json
        }
        Update: {
          computed_at?: string
          contributing_tracks?: number
          dominant_genre?: string | null
          updated_at?: string
          user_id?: string
          vector?: Json
        }
        Relationships: []
      }
      user_preferences: {
        Row: {
          collaborative_sync: boolean
          include_incognito: boolean
          status: string
          updated_at: string
          user_id: string
        }
        Insert: {
          collaborative_sync?: boolean
          include_incognito?: boolean
          status?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          collaborative_sync?: boolean
          include_incognito?: boolean
          status?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      user_taste_profile: {
        Row: {
          completion_loyalty: number | null
          computed_at: string
          country_diversity: number | null
          entropy: number | null
          exploration_rate: number | null
          genre_coverage_pct: number
          has_l2: boolean
          has_l3: boolean
          identity_blurb: string | null
          identity_words: string[]
          impatience: number | null
          intentionality: number | null
          is_mature: boolean
          is_night_owl: boolean | null
          mainstream_ness: number | null
          mainstream_source: string | null
          peak_hour: number | null
          shuffle_reliance: number | null
          updated_at: string
          user_id: string
        }
        Insert: {
          completion_loyalty?: number | null
          computed_at?: string
          country_diversity?: number | null
          entropy?: number | null
          exploration_rate?: number | null
          genre_coverage_pct?: number
          has_l2?: boolean
          has_l3?: boolean
          identity_blurb?: string | null
          identity_words?: string[]
          impatience?: number | null
          intentionality?: number | null
          is_mature?: boolean
          is_night_owl?: boolean | null
          mainstream_ness?: number | null
          mainstream_source?: string | null
          peak_hour?: number | null
          shuffle_reliance?: number | null
          updated_at?: string
          user_id: string
        }
        Update: {
          completion_loyalty?: number | null
          computed_at?: string
          country_diversity?: number | null
          entropy?: number | null
          exploration_rate?: number | null
          genre_coverage_pct?: number
          has_l2?: boolean
          has_l3?: boolean
          identity_blurb?: string | null
          identity_words?: string[]
          impatience?: number | null
          intentionality?: number | null
          is_mature?: boolean
          is_night_owl?: boolean | null
          mainstream_ness?: number | null
          mainstream_source?: string | null
          peak_hour?: number | null
          shuffle_reliance?: number | null
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      user_top_strips: {
        Row: {
          artist: string | null
          computed_at: string
          id: string
          is_hidden: boolean
          merge_key: string
          rank: number
          strip: string
          title: string | null
          track_id: string | null
          user_id: string
          weight: number
        }
        Insert: {
          artist?: string | null
          computed_at?: string
          id?: string
          is_hidden?: boolean
          merge_key: string
          rank: number
          strip: string
          title?: string | null
          track_id?: string | null
          user_id: string
          weight?: number
        }
        Update: {
          artist?: string | null
          computed_at?: string
          id?: string
          is_hidden?: boolean
          merge_key?: string
          rank?: number
          strip?: string
          title?: string | null
          track_id?: string | null
          user_id?: string
          weight?: number
        }
        Relationships: [
          {
            foreignKeyName: "user_top_strips_track_id_fkey"
            columns: ["track_id"]
            isOneToOne: false
            referencedRelation: "tracks"
            referencedColumns: ["id"]
          },
        ]
      }
      user_track_weights: {
        Row: {
          artist: string | null
          computed_at: string
          decayed_weight: number
          final_weight: number
          first_played_at: string | null
          id: string
          is_evergreen: boolean
          last_played_at: string | null
          merge_key: string
          play_count: number
          raw_weight: number
          representative_track_id: string | null
          title: string | null
          user_id: string
        }
        Insert: {
          artist?: string | null
          computed_at?: string
          decayed_weight?: number
          final_weight?: number
          first_played_at?: string | null
          id?: string
          is_evergreen?: boolean
          last_played_at?: string | null
          merge_key: string
          play_count?: number
          raw_weight?: number
          representative_track_id?: string | null
          title?: string | null
          user_id: string
        }
        Update: {
          artist?: string | null
          computed_at?: string
          decayed_weight?: number
          final_weight?: number
          first_played_at?: string | null
          id?: string
          is_evergreen?: boolean
          last_played_at?: string | null
          merge_key?: string
          play_count?: number
          raw_weight?: number
          representative_track_id?: string | null
          title?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "user_track_weights_representative_track_id_fkey"
            columns: ["representative_track_id"]
            isOneToOne: false
            referencedRelation: "tracks"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      cooldown_get: {
        Args: { p_provider: string }
        Returns: {
          blocked_until: string
          hit_count: number
          reason: string
        }[]
      }
      cooldown_set: {
        Args: { p_blocked_until: string; p_provider: string; p_reason: string }
        Returns: undefined
      }
      get_my_profile: {
        Args: never
        Returns: {
          avatar_url: string
          created_at: string
          display_name: string
          id: string
        }[]
      }
      insert_tracks_batch: {
        Args: { p_tracks: Json }
        Returns: {
          spotify_id: string
          track_id: string
        }[]
      }
      recap_hourly_pattern: {
        Args: { p_from?: string; p_to?: string; p_user_id: string }
        Returns: {
          hour: number
          play_count: number
          total_ms: number
        }[]
      }
      recap_listening_summary: {
        Args: { p_from?: string; p_to?: string; p_user_id: string }
        Returns: {
          total_artists: number
          total_ms: number
          total_tracks: number
        }[]
      }
      recap_platform_breakdown: {
        Args: { p_from?: string; p_to?: string; p_user_id: string }
        Returns: {
          percentage: number
          play_count: number
          source: string
        }[]
      }
      recap_top_artists: {
        Args: {
          p_from?: string
          p_limit?: number
          p_to?: string
          p_user_id: string
        }
        Returns: {
          artist_name: string
          play_count: number
          total_ms: number
        }[]
      }
      recap_top_tracks: {
        Args: {
          p_from?: string
          p_limit?: number
          p_to?: string
          p_user_id: string
        }
        Returns: {
          artist_name: string
          play_count: number
          skip_count: number
          title: string
          total_ms: number
          track_id: string
        }[]
      }
      record_run: {
        Args: {
          p_error: string
          p_job_id: string
          p_outcome: string
          p_run_type: string
          p_stats: Json
        }
        Returns: string
      }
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
  graphql_public: {
    Enums: {},
  },
  public: {
    Enums: {},
  },
} as const
