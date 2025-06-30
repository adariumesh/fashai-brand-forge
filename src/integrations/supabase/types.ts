export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  public: {
    Tables: {
      designs: {
        Row: {
          ai_metadata: Json | null
          asset_url: string
          cost_estimate: number | null
          created_at: string
          description: string | null
          design_metadata: Json | null
          id: string
          last_viewed_at: string | null
          mockups: Json | null
          placements: string[]
          prompt: string
          published_at: string | null
          status: string
          tags: string[]
          title: string | null
          updated_at: string
          user_id: string
        }
        Insert: {
          ai_metadata?: Json | null
          asset_url: string
          cost_estimate?: number | null
          created_at?: string
          description?: string | null
          design_metadata?: Json | null
          id?: string
          last_viewed_at?: string | null
          mockups?: Json | null
          placements?: string[]
          prompt: string
          published_at?: string | null
          status?: string
          tags?: string[]
          title?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          ai_metadata?: Json | null
          asset_url?: string
          cost_estimate?: number | null
          created_at?: string
          description?: string | null
          design_metadata?: Json | null
          id?: string
          last_viewed_at?: string | null
          mockups?: Json | null
          placements?: string[]
          prompt?: string
          published_at?: string | null
          status?: string
          tags?: string[]
          title?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      design_versions: {
        Row: {
          ai_metadata: Json | null
          asset_url: string
          created_at: string
          design_id: string
          design_metadata: Json | null
          id: string
          mockups: Json | null
          placements: string[]
          prompt: string
          version_number: number
        }
        Insert: {
          ai_metadata?: Json | null
          asset_url: string
          created_at?: string
          design_id: string
          design_metadata?: Json | null
          id?: string
          mockups?: Json | null
          placements?: string[]
          prompt: string
          version_number?: number
        }
        Update: {
          ai_metadata?: Json | null
          asset_url?: string
          created_at?: string
          design_id?: string
          design_metadata?: Json | null
          id?: string
          mockups?: Json | null
          placements?: string[]
          prompt?: string
          version_number?: number
        }
        Relationships: [
          {
            foreignKeyName: "design_versions_design_id_fkey"
            columns: ["design_id"]
            isOneToOne: false
            referencedRelation: "designs"
            referencedColumns: ["id"]
          },
        ]
      }
      user_preferences: {
        Row: {
          auto_save_drafts: boolean | null
          auto_save_interval: number | null
          created_at: string
          default_product_id: string | null
          design_preferences: Json | null
          id: string
          notification_preferences: Json | null
          preferred_placements: string[] | null
          updated_at: string
          user_id: string
        }
        Insert: {
          auto_save_drafts?: boolean | null
          auto_save_interval?: number | null
          created_at?: string
          default_product_id?: string | null
          design_preferences?: Json | null
          id?: string
          notification_preferences?: Json | null
          preferred_placements?: string[] | null
          updated_at?: string
          user_id: string
        }
        Update: {
          auto_save_drafts?: boolean | null
          auto_save_interval?: number | null
          created_at?: string
          default_product_id?: string | null
          design_preferences?: Json | null
          id?: string
          notification_preferences?: Json | null
          preferred_placements?: string[] | null
          updated_at?: string
          user_id?: string
        }
        Relationships: []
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

type DefaultSchema = Database[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof Database },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof Database
  }
    ? keyof (Database[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        Database[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never = never,
> = DefaultSchemaTableNameOrOptions extends { schema: keyof Database }
  ? (Database[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      Database[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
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
    | { schema: keyof Database },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof Database
  }
    ? keyof Database[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
> = DefaultSchemaTableNameOrOptions extends { schema: keyof Database }
  ? Database[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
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
    | { schema: keyof Database },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof Database
  }
    ? keyof Database[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
> = DefaultSchemaTableNameOrOptions extends { schema: keyof Database }
  ? Database[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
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
    | { schema: keyof Database },
  EnumName extends DefaultSchemaEnumNameOrOptions extends {
    schema: keyof Database
  }
    ? keyof Database[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never = never,
> = DefaultSchemaEnumNameOrOptions extends { schema: keyof Database }
  ? Database[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof Database },
  CompositeTypeName extends PublicCompositeTypeNameOrOptions extends {
    schema: keyof Database
  }
    ? keyof Database[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never = never,
> = PublicCompositeTypeNameOrOptions extends { schema: keyof Database }
  ? Database[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  public: {
    Enums: {},
  },
} as const
