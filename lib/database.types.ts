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
      bets: {
        Row: {
          audit_notes: string | null
          error_classification: string | null
          final_score: string | null
          fixture_id: string | null
          id: string
          market: string
          odds: number | null
          placed_at: string
          profit: number | null
          result: string | null
          selection: string
          settled_at: string | null
          stake: number | null
        }
        Insert: {
          audit_notes?: string | null
          error_classification?: string | null
          final_score?: string | null
          fixture_id?: string | null
          id?: string
          market: string
          odds?: number | null
          placed_at?: string
          profit?: number | null
          result?: string | null
          selection: string
          settled_at?: string | null
          stake?: number | null
        }
        Update: {
          audit_notes?: string | null
          error_classification?: string | null
          final_score?: string | null
          fixture_id?: string | null
          id?: string
          market?: string
          odds?: number | null
          placed_at?: string
          profit?: number | null
          result?: string | null
          selection?: string
          settled_at?: string | null
          stake?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "bets_fixture_id_fkey"
            columns: ["fixture_id"]
            isOneToOne: false
            referencedRelation: "fixtures"
            referencedColumns: ["id"]
          },
        ]
      }
      bookmaker_odds: {
        Row: {
          bookmaker: string
          fixture_id: string
          id: string
          is_verified: boolean
          jurisdiction: string | null
          line: number | null
          market: string
          odds: number
          recorded_at: string
          research_run_id: string | null
          selection: string
          source_url: string | null
        }
        Insert: {
          bookmaker: string
          fixture_id: string
          id?: string
          is_verified?: boolean
          jurisdiction?: string | null
          line?: number | null
          market: string
          odds: number
          recorded_at?: string
          research_run_id?: string | null
          selection: string
          source_url?: string | null
        }
        Update: {
          bookmaker?: string
          fixture_id?: string
          id?: string
          is_verified?: boolean
          jurisdiction?: string | null
          line?: number | null
          market?: string
          odds?: number
          recorded_at?: string
          research_run_id?: string | null
          selection?: string
          source_url?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "bookmaker_odds_fixture_id_fkey"
            columns: ["fixture_id"]
            isOneToOne: false
            referencedRelation: "fixtures"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "bookmaker_odds_research_run_id_fkey"
            columns: ["research_run_id"]
            isOneToOne: false
            referencedRelation: "research_runs"
            referencedColumns: ["id"]
          },
        ]
      }
      fixtures: {
        Row: {
          away_team: string
          canonical_away_team: string | null
          canonical_competition: string | null
          canonical_home_team: string | null
          competition: string | null
          created_at: string
          home_team: string
          id: string
          identity_confidence: number | null
          identity_notes: string | null
          identity_resolved_at: string | null
          identity_source_urls: string[]
          identity_status: string
          kickoff: string | null
          status: string
          updated_at: string
          venue: string | null
        }
        Insert: {
          away_team: string
          canonical_away_team?: string | null
          canonical_competition?: string | null
          canonical_home_team?: string | null
          competition?: string | null
          created_at?: string
          home_team: string
          id?: string
          identity_confidence?: number | null
          identity_notes?: string | null
          identity_resolved_at?: string | null
          identity_source_urls?: string[]
          identity_status?: string
          kickoff?: string | null
          status?: string
          updated_at?: string
          venue?: string | null
        }
        Update: {
          away_team?: string
          canonical_away_team?: string | null
          canonical_competition?: string | null
          canonical_home_team?: string | null
          competition?: string | null
          created_at?: string
          home_team?: string
          id?: string
          identity_confidence?: number | null
          identity_notes?: string | null
          identity_resolved_at?: string | null
          identity_source_urls?: string[]
          identity_status?: string
          kickoff?: string | null
          status?: string
          updated_at?: string
          venue?: string | null
        }
        Relationships: []
      }
      h2h_statistics: {
        Row: {
          avg_goals: number | null
          away_wins: number | null
          btts_rate: number | null
          created_at: string
          draws: number | null
          fixture_id: string
          home_wins: number | null
          id: string
          matches: number | null
          over_25_rate: number | null
          research_run_id: string | null
        }
        Insert: {
          avg_goals?: number | null
          away_wins?: number | null
          btts_rate?: number | null
          created_at?: string
          draws?: number | null
          fixture_id: string
          home_wins?: number | null
          id?: string
          matches?: number | null
          over_25_rate?: number | null
          research_run_id?: string | null
        }
        Update: {
          avg_goals?: number | null
          away_wins?: number | null
          btts_rate?: number | null
          created_at?: string
          draws?: number | null
          fixture_id?: string
          home_wins?: number | null
          id?: string
          matches?: number | null
          over_25_rate?: number | null
          research_run_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "h2h_statistics_fixture_id_fkey"
            columns: ["fixture_id"]
            isOneToOne: false
            referencedRelation: "fixtures"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "h2h_statistics_research_run_id_fkey"
            columns: ["research_run_id"]
            isOneToOne: false
            referencedRelation: "research_runs"
            referencedColumns: ["id"]
          },
        ]
      }
      messages: {
        Row: {
          body: string
          created_at: string
          id: string
          sender_id: string
          thread_id: string
        }
        Insert: {
          body: string
          created_at?: string
          id?: string
          sender_id: string
          thread_id: string
        }
        Update: {
          body?: string
          created_at?: string
          id?: string
          sender_id?: string
          thread_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "messages_thread_id_fkey"
            columns: ["thread_id"]
            isOneToOne: false
            referencedRelation: "threads"
            referencedColumns: ["id"]
          },
        ]
      }
      predictions: {
        Row: {
          confidence: number | null
          created_at: string
          fair_odds: number | null
          fixture_id: string
          id: string
          market: string
          model_version: string | null
          probability: number
          research_run_id: string | null
          selection: string
        }
        Insert: {
          confidence?: number | null
          created_at?: string
          fair_odds?: number | null
          fixture_id: string
          id?: string
          market: string
          model_version?: string | null
          probability: number
          research_run_id?: string | null
          selection: string
        }
        Update: {
          confidence?: number | null
          created_at?: string
          fair_odds?: number | null
          fixture_id?: string
          id?: string
          market?: string
          model_version?: string | null
          probability?: number
          research_run_id?: string | null
          selection?: string
        }
        Relationships: [
          {
            foreignKeyName: "predictions_fixture_id_fkey"
            columns: ["fixture_id"]
            isOneToOne: false
            referencedRelation: "fixtures"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "predictions_research_run_id_fkey"
            columns: ["research_run_id"]
            isOneToOne: false
            referencedRelation: "research_runs"
            referencedColumns: ["id"]
          },
        ]
      }
      profiles: {
        Row: {
          created_at: string
          display_name: string
          id: string
        }
        Insert: {
          created_at?: string
          display_name?: string
          id: string
        }
        Update: {
          created_at?: string
          display_name?: string
          id?: string
        }
        Relationships: []
      }
      research_claims: {
        Row: {
          claim_key: string
          claim_type: string
          confidence: number | null
          evidence_status: string
          fixture_id: string
          id: string
          research_run_id: string
          retrieved_at: string
          sample_definition: string | null
          source_id: string | null
          source_url: string | null
          statement: string
          subject: string
          value_number: number | null
          value_text: string | null
          value_unit: string | null
        }
        Insert: {
          claim_key: string
          claim_type: string
          confidence?: number | null
          evidence_status: string
          fixture_id: string
          id?: string
          research_run_id: string
          retrieved_at?: string
          sample_definition?: string | null
          source_id?: string | null
          source_url?: string | null
          statement: string
          subject: string
          value_number?: number | null
          value_text?: string | null
          value_unit?: string | null
        }
        Update: {
          claim_key?: string
          claim_type?: string
          confidence?: number | null
          evidence_status?: string
          fixture_id?: string
          id?: string
          research_run_id?: string
          retrieved_at?: string
          sample_definition?: string | null
          source_id?: string | null
          source_url?: string | null
          statement?: string
          subject?: string
          value_number?: number | null
          value_text?: string | null
          value_unit?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "research_claims_fixture_id_fkey"
            columns: ["fixture_id"]
            isOneToOne: false
            referencedRelation: "fixtures"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "research_claims_research_run_id_fkey"
            columns: ["research_run_id"]
            isOneToOne: false
            referencedRelation: "research_runs"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "research_claims_source_id_fkey"
            columns: ["source_id"]
            isOneToOne: false
            referencedRelation: "research_sources"
            referencedColumns: ["id"]
          },
        ]
      }
      research_runs: {
        Row: {
          completed_at: string | null
          created_at: string
          data_quality: number | null
          error_message: string | null
          fixture_id: string
          id: string
          model_version: string | null
          provider_response_id: string | null
          research_status: string
          research_summary: Json | null
          started_at: string | null
          updated_at: string
        }
        Insert: {
          completed_at?: string | null
          created_at?: string
          data_quality?: number | null
          error_message?: string | null
          fixture_id: string
          id?: string
          model_version?: string | null
          provider_response_id?: string | null
          research_status?: string
          research_summary?: Json | null
          started_at?: string | null
          updated_at?: string
        }
        Update: {
          completed_at?: string | null
          created_at?: string
          data_quality?: number | null
          error_message?: string | null
          fixture_id?: string
          id?: string
          model_version?: string | null
          provider_response_id?: string | null
          research_status?: string
          research_summary?: Json | null
          started_at?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "research_runs_fixture_id_fkey"
            columns: ["fixture_id"]
            isOneToOne: false
            referencedRelation: "fixtures"
            referencedColumns: ["id"]
          },
        ]
      }
      research_sources: {
        Row: {
          fixture_id: string
          id: string
          ledger_verified: boolean
          purpose: string | null
          reliability_score: number | null
          research_run_id: string | null
          retrieved_at: string
          source_name: string | null
          source_type: string | null
          source_url: string
        }
        Insert: {
          fixture_id: string
          id?: string
          ledger_verified?: boolean
          purpose?: string | null
          reliability_score?: number | null
          research_run_id?: string | null
          retrieved_at?: string
          source_name?: string | null
          source_type?: string | null
          source_url: string
        }
        Update: {
          fixture_id?: string
          id?: string
          ledger_verified?: boolean
          purpose?: string | null
          reliability_score?: number | null
          research_run_id?: string | null
          retrieved_at?: string
          source_name?: string | null
          source_type?: string | null
          source_url?: string
        }
        Relationships: [
          {
            foreignKeyName: "research_sources_fixture_id_fkey"
            columns: ["fixture_id"]
            isOneToOne: false
            referencedRelation: "fixtures"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "research_sources_research_run_id_fkey"
            columns: ["research_run_id"]
            isOneToOne: false
            referencedRelation: "research_runs"
            referencedColumns: ["id"]
          },
        ]
      }
      team_news: {
        Row: {
          confidence: number | null
          created_at: string
          description: string | null
          fixture_id: string
          id: string
          news_type: string | null
          player_name: string | null
          research_run_id: string | null
          source_url: string | null
          status: string | null
          team: string | null
        }
        Insert: {
          confidence?: number | null
          created_at?: string
          description?: string | null
          fixture_id: string
          id?: string
          news_type?: string | null
          player_name?: string | null
          research_run_id?: string | null
          source_url?: string | null
          status?: string | null
          team?: string | null
        }
        Update: {
          confidence?: number | null
          created_at?: string
          description?: string | null
          fixture_id?: string
          id?: string
          news_type?: string | null
          player_name?: string | null
          research_run_id?: string | null
          source_url?: string | null
          status?: string | null
          team?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "team_news_fixture_id_fkey"
            columns: ["fixture_id"]
            isOneToOne: false
            referencedRelation: "fixtures"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "team_news_research_run_id_fkey"
            columns: ["research_run_id"]
            isOneToOne: false
            referencedRelation: "research_runs"
            referencedColumns: ["id"]
          },
        ]
      }
      team_statistics: {
        Row: {
          avg_cards: number | null
          avg_corners_against: number | null
          avg_corners_for: number | null
          avg_goals_against: number | null
          avg_goals_for: number | null
          avg_xg: number | null
          avg_xga: number | null
          btts_rate: number | null
          confidence: number | null
          created_at: string
          draws: number | null
          fixture_id: string
          goals_against: number | null
          goals_for: number | null
          id: string
          losses: number | null
          matches: number | null
          over_15_rate: number | null
          over_25_rate: number | null
          research_run_id: string | null
          sample_type: string
          team: string
          under_35_rate: number | null
          wins: number | null
        }
        Insert: {
          avg_cards?: number | null
          avg_corners_against?: number | null
          avg_corners_for?: number | null
          avg_goals_against?: number | null
          avg_goals_for?: number | null
          avg_xg?: number | null
          avg_xga?: number | null
          btts_rate?: number | null
          confidence?: number | null
          created_at?: string
          draws?: number | null
          fixture_id: string
          goals_against?: number | null
          goals_for?: number | null
          id?: string
          losses?: number | null
          matches?: number | null
          over_15_rate?: number | null
          over_25_rate?: number | null
          research_run_id?: string | null
          sample_type?: string
          team: string
          under_35_rate?: number | null
          wins?: number | null
        }
        Update: {
          avg_cards?: number | null
          avg_corners_against?: number | null
          avg_corners_for?: number | null
          avg_goals_against?: number | null
          avg_goals_for?: number | null
          avg_xg?: number | null
          avg_xga?: number | null
          btts_rate?: number | null
          confidence?: number | null
          created_at?: string
          draws?: number | null
          fixture_id?: string
          goals_against?: number | null
          goals_for?: number | null
          id?: string
          losses?: number | null
          matches?: number | null
          over_15_rate?: number | null
          over_25_rate?: number | null
          research_run_id?: string | null
          sample_type?: string
          team?: string
          under_35_rate?: number | null
          wins?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "team_statistics_fixture_id_fkey"
            columns: ["fixture_id"]
            isOneToOne: false
            referencedRelation: "fixtures"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "team_statistics_research_run_id_fkey"
            columns: ["research_run_id"]
            isOneToOne: false
            referencedRelation: "research_runs"
            referencedColumns: ["id"]
          },
        ]
      }
      thread_members: {
        Row: {
          created_at: string
          role: string
          thread_id: string
          user_id: string
        }
        Insert: {
          created_at?: string
          role?: string
          thread_id: string
          user_id: string
        }
        Update: {
          created_at?: string
          role?: string
          thread_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "thread_members_thread_id_fkey"
            columns: ["thread_id"]
            isOneToOne: false
            referencedRelation: "threads"
            referencedColumns: ["id"]
          },
        ]
      }
      thread_summaries: {
        Row: {
          created_at: string
          id: string
          message_ids: string[]
          model: string
          summarized_by: string
          summary: string
          thread_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          message_ids?: string[]
          model?: string
          summarized_by: string
          summary: string
          thread_id: string
        }
        Update: {
          created_at?: string
          id?: string
          message_ids?: string[]
          model?: string
          summarized_by?: string
          summary?: string
          thread_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "thread_summaries_thread_id_fkey"
            columns: ["thread_id"]
            isOneToOne: false
            referencedRelation: "threads"
            referencedColumns: ["id"]
          },
        ]
      }
      threads: {
        Row: {
          created_at: string
          created_by: string
          id: string
          title: string | null
          updated_at: string
        }
        Insert: {
          created_at?: string
          created_by: string
          id?: string
          title?: string | null
          updated_at?: string
        }
        Update: {
          created_at?: string
          created_by?: string
          id?: string
          title?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      value_results: {
        Row: {
          bookmaker_odds: number | null
          created_at: string
          expected_value: number | null
          fair_odds: number | null
          fixture_id: string
          id: string
          market: string
          probability: number | null
          research_run_id: string | null
          selection: string
        }
        Insert: {
          bookmaker_odds?: number | null
          created_at?: string
          expected_value?: number | null
          fair_odds?: number | null
          fixture_id: string
          id?: string
          market: string
          probability?: number | null
          research_run_id?: string | null
          selection: string
        }
        Update: {
          bookmaker_odds?: number | null
          created_at?: string
          expected_value?: number | null
          fair_odds?: number | null
          fixture_id?: string
          id?: string
          market?: string
          probability?: number | null
          research_run_id?: string | null
          selection?: string
        }
        Relationships: [
          {
            foreignKeyName: "value_results_fixture_id_fkey"
            columns: ["fixture_id"]
            isOneToOne: false
            referencedRelation: "fixtures"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "value_results_research_run_id_fkey"
            columns: ["research_run_id"]
            isOneToOne: false
            referencedRelation: "research_runs"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      [_ in never]: never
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
