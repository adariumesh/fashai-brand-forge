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
          tags: string[] | null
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
          tags?: string[] | null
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
          tags?: string[] | null
          title?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      orders: {
        Row: {
          created_at: string | null
          currency: string | null
          customer_info: Json
          design_id: string | null
          estimated_delivery: string | null
          id: string
          order_details: Json
          payment_method: string | null
          payment_status: string | null
          printify_order_id: string | null
          printify_product_id: string | null
          shipping_address: Json
          status: string | null
          total_amount: number | null
          tracking_number: string | null
          updated_at: string | null
          user_id: string
        }
        Insert: {
          created_at?: string | null
          currency?: string | null
          customer_info?: Json
          design_id?: string | null
          estimated_delivery?: string | null
          id?: string
          order_details?: Json
          payment_method?: string | null
          payment_status?: string | null
          printify_order_id?: string | null
          printify_product_id?: string | null
          shipping_address?: Json
          status?: string | null
          total_amount?: number | null
          tracking_number?: string | null
          updated_at?: string | null
          user_id: string
        }
        Update: {
          created_at?: string | null
          currency?: string | null
          customer_info?: Json
          design_id?: string | null
          estimated_delivery?: string | null
          id?: string
          order_details?: Json
          payment_method?: string | null
          payment_status?: string | null
          printify_order_id?: string | null
          printify_product_id?: string | null
          shipping_address?: Json
          status?: string | null
          total_amount?: number | null
          tracking_number?: string | null
          updated_at?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "orders_design_id_fkey"
            columns: ["design_id"]
            isOneToOne: false
            referencedRelation: "designs"
            referencedColumns: ["id"]
          },
        ]
      }
      printify_product_cache: {
        Row: {
          base_price: number | null
          blueprint_id: number | null
          brand: string | null
          cached_at: string
          category: string | null
          created_at: string
          description: string | null
          id: string
          images: Json | null
          is_available: boolean | null
          model: string | null
          popularity_score: number | null
          print_areas: Json | null
          print_providers: Json | null
          printify_id: number
          tags: string[] | null
          title: string
          updated_at: string
          variants: Json | null
        }
        Insert: {
          base_price?: number | null
          blueprint_id?: number | null
          brand?: string | null
          cached_at?: string
          category?: string | null
          created_at?: string
          description?: string | null
          id?: string
          images?: Json | null
          is_available?: boolean | null
          model?: string | null
          popularity_score?: number | null
          print_areas?: Json | null
          print_providers?: Json | null
          printify_id: number
          tags?: string[] | null
          title: string
          updated_at?: string
          variants?: Json | null
        }
        Update: {
          base_price?: number | null
          blueprint_id?: number | null
          brand?: string | null
          cached_at?: string
          category?: string | null
          created_at?: string
          description?: string | null
          id?: string
          images?: Json | null
          is_available?: boolean | null
          model?: string | null
          popularity_score?: number | null
          print_areas?: Json | null
          print_providers?: Json | null
          printify_id?: number
          tags?: string[] | null
          title?: string
          updated_at?: string
          variants?: Json | null
        }
        Relationships: []
      }
      publications: {
        Row: {
          created_at: string
          design_id: string
          id: string
          publication_metadata: Json
          reviewed_at: string | null
          reviewed_by: string | null
          reviewer_notes: string | null
          status: string
          updated_at: string
          user_id: string
        }
        Insert: {
          created_at?: string
          design_id: string
          id?: string
          publication_metadata?: Json
          reviewed_at?: string | null
          reviewed_by?: string | null
          reviewer_notes?: string | null
          status?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          design_id?: string
          id?: string
          publication_metadata?: Json
          reviewed_at?: string | null
          reviewed_by?: string | null
          reviewer_notes?: string | null
          status?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "publications_design_id_fkey"
            columns: ["design_id"]
            isOneToOne: true
            referencedRelation: "designs"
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
