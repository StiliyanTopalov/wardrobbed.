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
    PostgrestVersion: "17.2"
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
      ai_usage: {
        Row: {
          created_at: string
          date: string
          function: string
          id: number
          input_tokens: number
          model: string
          output_tokens: number
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          date?: string
          function: string
          id?: never
          input_tokens?: number
          model: string
          output_tokens?: number
          user_id?: string
        }
        Update: {
          created_at?: string
          date?: string
          function?: string
          id?: never
          input_tokens?: number
          model?: string
          output_tokens?: number
          user_id?: string
        }
        Relationships: []
      }
      gmail_connections: {
        Row: {
          created_at: string
          email: string
          last_sync_at: string | null
          refresh_token_encrypted: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          email: string
          last_sync_at?: string | null
          refresh_token_encrypted: string
          user_id: string
        }
        Update: {
          created_at?: string
          email?: string
          last_sync_at?: string | null
          refresh_token_encrypted?: string
          user_id?: string
        }
        Relationships: []
      }
      import_candidates: {
        Row: {
          created_at: string
          id: string
          image_url: string | null
          parsed: Json | null
          raw: Json | null
          source: string
          status: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          image_url?: string | null
          parsed?: Json | null
          raw?: Json | null
          source: string
          status?: string
          user_id?: string
        }
        Update: {
          created_at?: string
          id?: string
          image_url?: string | null
          parsed?: Json | null
          raw?: Json | null
          source?: string
          status?: string
          user_id?: string
        }
        Relationships: []
      }
      inspirations: {
        Row: {
          analysis: Json | null
          created_at: string
          id: string
          image_path: string
          match_result: Json | null
          match_score: number | null
          source_url: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          analysis?: Json | null
          created_at?: string
          id?: string
          image_path: string
          match_result?: Json | null
          match_score?: number | null
          source_url?: string | null
          user_id?: string
        }
        Update: {
          analysis?: Json | null
          created_at?: string
          id?: string
          image_path?: string
          match_result?: Json | null
          match_score?: number | null
          source_url?: string | null
          user_id?: string
        }
        Relationships: []
      }
      items: {
        Row: {
          ai_tags: NonNullable<Json>
          archived: boolean
          brand: string | null
          category: string
          colors: string[]
          created_at: string
          currency: string
          external_ref: string | null
          fit: string | null
          formality: number | null
          id: string
          image_path: string | null
          length: string | null
          material: string | null
          name: string
          notes: string | null
          original_image_path: string | null
          pattern: string | null
          price: number | null
          product_url: string | null
          purchase_date: string | null
          rise: string | null
          season: string[]
          silhouette: string | null
          size: string | null
          source: string
          subcategory: string | null
          updated_at: string
          user_edited_fields: string[]
          user_id: string
        }
        ComputedFields: never
        Insert: {
          ai_tags?: NonNullable<Json>
          archived?: boolean
          brand?: string | null
          category: string
          colors?: string[]
          created_at?: string
          currency?: string
          external_ref?: string | null
          fit?: string | null
          formality?: number | null
          id?: string
          image_path?: string | null
          length?: string | null
          material?: string | null
          name?: string
          notes?: string | null
          original_image_path?: string | null
          pattern?: string | null
          price?: number | null
          product_url?: string | null
          purchase_date?: string | null
          rise?: string | null
          season?: string[]
          silhouette?: string | null
          size?: string | null
          source?: string
          subcategory?: string | null
          updated_at?: string
          user_edited_fields?: string[]
          user_id?: string
        }
        Update: {
          ai_tags?: NonNullable<Json>
          archived?: boolean
          brand?: string | null
          category?: string
          colors?: string[]
          created_at?: string
          currency?: string
          external_ref?: string | null
          fit?: string | null
          formality?: number | null
          id?: string
          image_path?: string | null
          length?: string | null
          material?: string | null
          name?: string
          notes?: string | null
          original_image_path?: string | null
          pattern?: string | null
          price?: number | null
          product_url?: string | null
          purchase_date?: string | null
          rise?: string | null
          season?: string[]
          silhouette?: string | null
          size?: string | null
          source?: string
          subcategory?: string | null
          updated_at?: string
          user_edited_fields?: string[]
          user_id?: string
        }
        Relationships: []
      }
      outfit_items: {
        Row: {
          item_id: string
          outfit_id: string
          rotation: number
          scale: number
          x: number
          y: number
          z: number
        }
        ComputedFields: never
        Insert: {
          item_id: string
          outfit_id: string
          rotation?: number
          scale?: number
          x?: number
          y?: number
          z?: number
        }
        Update: {
          item_id?: string
          outfit_id?: string
          rotation?: number
          scale?: number
          x?: number
          y?: number
          z?: number
        }
        Relationships: [
          {
            foreignKeyName: "outfit_items_item_id_fkey"
            columns: ["item_id"]
            isOneToOne: false
            referencedRelation: "item_wear_stats"
            referencedColumns: ["item_id"]
          },
          {
            foreignKeyName: "outfit_items_item_id_fkey"
            columns: ["item_id"]
            isOneToOne: false
            referencedRelation: "items"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "outfit_items_outfit_id_fkey"
            columns: ["outfit_id"]
            isOneToOne: false
            referencedRelation: "outfits"
            referencedColumns: ["id"]
          },
        ]
      }
      outfits: {
        Row: {
          cover_image_path: string | null
          created_at: string
          id: string
          inspiration_id: string | null
          name: string
          occasion: string | null
          season: string[]
          source: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          cover_image_path?: string | null
          created_at?: string
          id?: string
          inspiration_id?: string | null
          name?: string
          occasion?: string | null
          season?: string[]
          source?: string
          user_id?: string
        }
        Update: {
          cover_image_path?: string | null
          created_at?: string
          id?: string
          inspiration_id?: string | null
          name?: string
          occasion?: string | null
          season?: string[]
          source?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "outfits_inspiration_id_fkey"
            columns: ["inspiration_id"]
            isOneToOne: false
            referencedRelation: "inspirations"
            referencedColumns: ["id"]
          },
        ]
      }
      profiles: {
        Row: {
          city: string
          created_at: string
          display_name: string | null
          height_cm: number | null
          id: string
          lat: number
          lon: number
          size_bottom: string | null
          size_shoes: string | null
          size_top: string | null
          style_notes: string | null
        }
        ComputedFields: never
        Insert: {
          city?: string
          created_at?: string
          display_name?: string | null
          height_cm?: number | null
          id: string
          lat?: number
          lon?: number
          size_bottom?: string | null
          size_shoes?: string | null
          size_top?: string | null
          style_notes?: string | null
        }
        Update: {
          city?: string
          created_at?: string
          display_name?: string | null
          height_cm?: number | null
          id?: string
          lat?: number
          lon?: number
          size_bottom?: string | null
          size_shoes?: string | null
          size_top?: string | null
          style_notes?: string | null
        }
        Relationships: []
      }
      wear_logs: {
        Row: {
          created_at: string
          date: string
          id: string
          item_ids: string[]
          outfit_id: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          date?: string
          id?: string
          item_ids?: string[]
          outfit_id?: string | null
          user_id?: string
        }
        Update: {
          created_at?: string
          date?: string
          id?: string
          item_ids?: string[]
          outfit_id?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "wear_logs_outfit_id_fkey"
            columns: ["outfit_id"]
            isOneToOne: false
            referencedRelation: "outfits"
            referencedColumns: ["id"]
          },
        ]
      }
      wishlist: {
        Row: {
          created_at: string
          description: string
          id: string
          inspiration_id: string | null
          reason: string | null
          search_keywords: string[]
          unlocks_outfits: number | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          description: string
          id?: string
          inspiration_id?: string | null
          reason?: string | null
          search_keywords?: string[]
          unlocks_outfits?: number | null
          user_id?: string
        }
        Update: {
          created_at?: string
          description?: string
          id?: string
          inspiration_id?: string | null
          reason?: string | null
          search_keywords?: string[]
          unlocks_outfits?: number | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "wishlist_inspiration_id_fkey"
            columns: ["inspiration_id"]
            isOneToOne: false
            referencedRelation: "inspirations"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      item_wear_stats: {
        Row: {
          item_id: string | null
          last_worn: string | null
          wear_count: number | null
        }
        ComputedFields: never
        Relationships: []
      }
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
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never) = never,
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
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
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
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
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
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never) = never,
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
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never) = never,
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
