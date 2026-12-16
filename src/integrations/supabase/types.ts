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
    PostgrestVersion: "14.18"
  }
  public: {
    Tables: {
      admin_audit_logs: {
        Row: {
          action: string
          actor_id: string | null
          created_at: string
          id: string
          record_id: string
          resource: string
          subject_user_id: string | null
        }
        ComputedFields: never
        Insert: {
          action: string
          actor_id?: string | null
          created_at?: string
          id?: string
          record_id: string
          resource: string
          subject_user_id?: string | null
        }
        Update: {
          action?: string
          actor_id?: string | null
          created_at?: string
          id?: string
          record_id?: string
          resource?: string
          subject_user_id?: string | null
        }
        Relationships: []
      }
      admin_operations: {
        Row: {
          created_at: string
          description: string
          frequency: string | null
          id: string
          kind: string
          last_completed_at: string | null
          notes: string
          responsible: string
          status: string
          title: string
          updated_at: string
          updated_by: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          description?: string
          frequency?: string | null
          id: string
          kind: string
          last_completed_at?: string | null
          notes?: string
          responsible?: string
          status?: string
          title: string
          updated_at?: string
          updated_by?: string | null
        }
        Update: {
          created_at?: string
          description?: string
          frequency?: string | null
          id?: string
          kind?: string
          last_completed_at?: string | null
          notes?: string
          responsible?: string
          status?: string
          title?: string
          updated_at?: string
          updated_by?: string | null
        }
        Relationships: []
      }
      app_usage_logs: {
        Row: {
          created_at: string
          event_kind: string
          id: string
          module: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          event_kind: string
          id?: string
          module: string
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          event_kind?: string
          id?: string
          module?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      app_user_activity: {
        Row: {
          created_at: string
          last_active_at: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          last_active_at?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          last_active_at?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      events: {
        Row: {
          created_at: string
          date: string
          end_time: string | null
          google_calendar_id: string | null
          google_event_id: string | null
          id: string
          last_synced_at: string | null
          linked_show_id: string | null
          local: string | null
          notes: string | null
          playlist_id: string | null
          realizado: boolean
          start_time: string
          sync_status: string
          tipo: string
          title: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          date: string
          end_time?: string | null
          google_calendar_id?: string | null
          google_event_id?: string | null
          id?: string
          last_synced_at?: string | null
          linked_show_id?: string | null
          local?: string | null
          notes?: string | null
          playlist_id?: string | null
          realizado?: boolean
          start_time: string
          sync_status?: string
          tipo?: string
          title: string
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          date?: string
          end_time?: string | null
          google_calendar_id?: string | null
          google_event_id?: string | null
          id?: string
          last_synced_at?: string | null
          linked_show_id?: string | null
          local?: string | null
          notes?: string | null
          playlist_id?: string | null
          realizado?: boolean
          start_time?: string
          sync_status?: string
          tipo?: string
          title?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "events_linked_show_id_fkey"
            columns: ["linked_show_id"]
            isOneToOne: false
            referencedRelation: "shows"
            referencedColumns: ["id"]
          },
        ]
      }
      expense_categories: {
        Row: {
          color: string
          created_at: string
          id: string
          name: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          color: string
          created_at?: string
          id?: string
          name: string
          updated_at?: string
          user_id: string
        }
        Update: {
          color?: string
          created_at?: string
          id?: string
          name?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      expenses: {
        Row: {
          categoria: string
          created_at: string
          data: string
          descricao: string
          external_id: string | null
          financial_context: string
          id: string
          import_batch_id: string | null
          import_fingerprint: string | null
          import_item_id: string | null
          internal_transfer: boolean
          origin: string | null
          show_id: string | null
          transfer_pair_id: string | null
          updated_at: string
          user_id: string
          valor: number
        }
        ComputedFields: never
        Insert: {
          categoria?: string
          created_at?: string
          data?: string
          descricao: string
          external_id?: string | null
          financial_context?: string
          id?: string
          import_batch_id?: string | null
          import_fingerprint?: string | null
          import_item_id?: string | null
          internal_transfer?: boolean
          origin?: string | null
          show_id?: string | null
          transfer_pair_id?: string | null
          updated_at?: string
          user_id: string
          valor?: number
        }
        Update: {
          categoria?: string
          created_at?: string
          data?: string
          descricao?: string
          external_id?: string | null
          financial_context?: string
          id?: string
          import_batch_id?: string | null
          import_fingerprint?: string | null
          import_item_id?: string | null
          internal_transfer?: boolean
          origin?: string | null
          show_id?: string | null
          transfer_pair_id?: string | null
          updated_at?: string
          user_id?: string
          valor?: number
        }
        Relationships: [
          {
            foreignKeyName: "expenses_import_batch_id_fkey"
            columns: ["import_batch_id"]
            isOneToOne: false
            referencedRelation: "statement_import_batches"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "expenses_import_item_id_fkey"
            columns: ["import_item_id"]
            isOneToOne: false
            referencedRelation: "statement_import_items"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "expenses_show_id_fkey"
            columns: ["show_id"]
            isOneToOne: false
            referencedRelation: "shows"
            referencedColumns: ["id"]
          },
        ]
      }
      financial_goal_transactions: {
        Row: {
          created_at: string
          goal_id: string
          id: string
          tipo: string
          updated_at: string
          user_id: string
          valor: number
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          goal_id: string
          id?: string
          tipo: string
          updated_at?: string
          user_id: string
          valor: number
        }
        Update: {
          created_at?: string
          goal_id?: string
          id?: string
          tipo?: string
          updated_at?: string
          user_id?: string
          valor?: number
        }
        Relationships: [
          {
            foreignKeyName: "financial_goal_transactions_goal_id_fkey"
            columns: ["goal_id"]
            isOneToOne: false
            referencedRelation: "financial_goals"
            referencedColumns: ["id"]
          },
        ]
      }
      financial_goals: {
        Row: {
          created_at: string
          data_fim: string | null
          data_inicio: string
          id: string
          nome: string
          periodo: string
          saldo_ajuste: number
          updated_at: string
          user_id: string
          valor_meta: number
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          data_fim?: string | null
          data_inicio?: string
          id?: string
          nome: string
          periodo?: string
          saldo_ajuste?: number
          updated_at?: string
          user_id: string
          valor_meta?: number
        }
        Update: {
          created_at?: string
          data_fim?: string | null
          data_inicio?: string
          id?: string
          nome?: string
          periodo?: string
          saldo_ajuste?: number
          updated_at?: string
          user_id?: string
          valor_meta?: number
        }
        Relationships: []
      }
      fixed_expenses: {
        Row: {
          ativo: boolean
          created_at: string
          descricao: string
          dia_vencimento: number
          id: string
          updated_at: string
          user_id: string
          valor: number
        }
        ComputedFields: never
        Insert: {
          ativo?: boolean
          created_at?: string
          descricao: string
          dia_vencimento?: number
          id?: string
          updated_at?: string
          user_id: string
          valor?: number
        }
        Update: {
          ativo?: boolean
          created_at?: string
          descricao?: string
          dia_vencimento?: number
          id?: string
          updated_at?: string
          user_id?: string
          valor?: number
        }
        Relationships: []
      }
      incomes: {
        Row: {
          categoria: string | null
          created_at: string
          data: string
          descricao: string
          external_id: string | null
          financial_context: string
          id: string
          import_batch_id: string | null
          import_fingerprint: string | null
          import_item_id: string | null
          internal_transfer: boolean
          source: string
          transfer_pair_id: string | null
          updated_at: string
          user_id: string
          valor: number
        }
        ComputedFields: never
        Insert: {
          categoria?: string | null
          created_at?: string
          data?: string
          descricao: string
          external_id?: string | null
          financial_context?: string
          id?: string
          import_batch_id?: string | null
          import_fingerprint?: string | null
          import_item_id?: string | null
          internal_transfer?: boolean
          source?: string
          transfer_pair_id?: string | null
          updated_at?: string
          user_id: string
          valor?: number
        }
        Update: {
          categoria?: string | null
          created_at?: string
          data?: string
          descricao?: string
          external_id?: string | null
          financial_context?: string
          id?: string
          import_batch_id?: string | null
          import_fingerprint?: string | null
          import_item_id?: string | null
          internal_transfer?: boolean
          source?: string
          transfer_pair_id?: string | null
          updated_at?: string
          user_id?: string
          valor?: number
        }
        Relationships: [
          {
            foreignKeyName: "incomes_import_batch_id_fkey"
            columns: ["import_batch_id"]
            isOneToOne: false
            referencedRelation: "statement_import_batches"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "incomes_import_item_id_fkey"
            columns: ["import_item_id"]
            isOneToOne: false
            referencedRelation: "statement_import_items"
            referencedColumns: ["id"]
          },
        ]
      }
      mp_payments: {
        Row: {
          amount_cents: number
          claimed_at: string | null
          coupon_code: string | null
          created_at: string
          currency: string
          email: string
          id: string
          mp_payment_id: string | null
          mp_preference_id: string | null
          offer_key: string
          paid_at: string | null
          period: string | null
          plan_label: string
          plan_type: string
          status: string
          status_detail: string | null
          updated_at: string
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          amount_cents: number
          claimed_at?: string | null
          coupon_code?: string | null
          created_at?: string
          currency?: string
          email: string
          id?: string
          mp_payment_id?: string | null
          mp_preference_id?: string | null
          offer_key: string
          paid_at?: string | null
          period?: string | null
          plan_label?: string
          plan_type: string
          status?: string
          status_detail?: string | null
          updated_at?: string
          user_id?: string | null
        }
        Update: {
          amount_cents?: number
          claimed_at?: string | null
          coupon_code?: string | null
          created_at?: string
          currency?: string
          email?: string
          id?: string
          mp_payment_id?: string | null
          mp_preference_id?: string | null
          offer_key?: string
          paid_at?: string | null
          period?: string | null
          plan_label?: string
          plan_type?: string
          status?: string
          status_detail?: string | null
          updated_at?: string
          user_id?: string | null
        }
        Relationships: []
      }
      musician_documents: {
        Row: {
          attachment_path: string | null
          created_at: string
          id: string
          model: string
          payload: NonNullable<Json>
          pdf_path: string
          show_id: string | null
          signed_at: string | null
          signed_name: string | null
          signed_path: string | null
          title: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          attachment_path?: string | null
          created_at?: string
          id?: string
          model: string
          payload: NonNullable<Json>
          pdf_path: string
          show_id?: string | null
          signed_at?: string | null
          signed_name?: string | null
          signed_path?: string | null
          title: string
          updated_at?: string
          user_id: string
        }
        Update: {
          attachment_path?: string | null
          created_at?: string
          id?: string
          model?: string
          payload?: NonNullable<Json>
          pdf_path?: string
          show_id?: string | null
          signed_at?: string | null
          signed_name?: string | null
          signed_path?: string | null
          title?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "musician_documents_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      musician_legal_profiles: {
        Row: {
          bank_details: string
          city: string
          complement: string
          created_at: string
          email: string
          full_name: string
          marital_status: string
          nationality: string
          neighborhood: string
          number: string
          phone: string
          pix_key: string
          profession: string
          rg: string
          rg_issuer: string
          state: string
          street: string
          tax_id: string
          updated_at: string
          user_id: string
          zip_code: string
        }
        ComputedFields: never
        Insert: {
          bank_details?: string
          city?: string
          complement?: string
          created_at?: string
          email?: string
          full_name?: string
          marital_status?: string
          nationality?: string
          neighborhood?: string
          number?: string
          phone?: string
          pix_key?: string
          profession?: string
          rg?: string
          rg_issuer?: string
          state?: string
          street?: string
          tax_id?: string
          updated_at?: string
          user_id: string
          zip_code?: string
        }
        Update: {
          bank_details?: string
          city?: string
          complement?: string
          created_at?: string
          email?: string
          full_name?: string
          marital_status?: string
          nationality?: string
          neighborhood?: string
          number?: string
          phone?: string
          pix_key?: string
          profession?: string
          rg?: string
          rg_issuer?: string
          state?: string
          street?: string
          tax_id?: string
          updated_at?: string
          user_id?: string
          zip_code?: string
        }
        Relationships: [
          {
            foreignKeyName: "musician_legal_profiles_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: true
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      my_musicians: {
        Row: {
          created_at: string
          default_fee: number
          id: string
          instrument: string
          name: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          default_fee?: number
          id?: string
          instrument?: string
          name: string
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          default_fee?: number
          id?: string
          instrument?: string
          name?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      notification_logs: {
        Row: {
          created_at: string
          delivery_status: string
          error: string | null
          event_id: string | null
          event_type: string
          id: string
          message_body: string | null
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          delivery_status?: string
          error?: string | null
          event_id?: string | null
          event_type?: string
          id?: string
          message_body?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          delivery_status?: string
          error?: string | null
          event_id?: string | null
          event_type?: string
          id?: string
          message_body?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      notification_settings: {
        Row: {
          created_at: string
          enable_whatsapp: boolean
          updated_at: string
          user_id: string
          whatsapp_number: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          enable_whatsapp?: boolean
          updated_at?: string
          user_id: string
          whatsapp_number?: string | null
        }
        Update: {
          created_at?: string
          enable_whatsapp?: boolean
          updated_at?: string
          user_id?: string
          whatsapp_number?: string | null
        }
        Relationships: []
      }
      piggy_bank_transactions: {
        Row: {
          created_at: string
          data: string
          id: string
          piggy_bank_id: string
          tipo: string
          updated_at: string
          user_id: string
          valor: number
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          data?: string
          id?: string
          piggy_bank_id: string
          tipo: string
          updated_at?: string
          user_id: string
          valor: number
        }
        Update: {
          created_at?: string
          data?: string
          id?: string
          piggy_bank_id?: string
          tipo?: string
          updated_at?: string
          user_id?: string
          valor?: number
        }
        Relationships: [
          {
            foreignKeyName: "piggy_bank_transactions_piggy_bank_id_fkey"
            columns: ["piggy_bank_id"]
            isOneToOne: false
            referencedRelation: "piggy_banks"
            referencedColumns: ["id"]
          },
        ]
      }
      piggy_banks: {
        Row: {
          created_at: string
          id: string
          nome: string
          objetivo: number | null
          updated_at: string
          user_id: string
          valor_atual: number
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          nome: string
          objetivo?: number | null
          updated_at?: string
          user_id: string
          valor_atual?: number
        }
        Update: {
          created_at?: string
          id?: string
          nome?: string
          objetivo?: number | null
          updated_at?: string
          user_id?: string
          valor_atual?: number
        }
        Relationships: []
      }
      profiles: {
        Row: {
          cidade: string | null
          created_at: string
          email: string | null
          estado: string | null
          genero_musical: string | null
          google_calendar_enabled: boolean
          google_calendar_status: string
          google_connected_at: string | null
          id: string
          is_vip: boolean
          name: string
          onboarding_completed: boolean
          plan: string | null
          plan_expires_at: string | null
          plan_type: string | null
          status: string
          tipo_musico: string | null
          updated_at: string
          vip_expires_at: string | null
          vip_notes: string | null
          whatsapp: string | null
        }
        ComputedFields: never
        Insert: {
          cidade?: string | null
          created_at?: string
          email?: string | null
          estado?: string | null
          genero_musical?: string | null
          google_calendar_enabled?: boolean
          google_calendar_status?: string
          google_connected_at?: string | null
          id?: string
          is_vip?: boolean
          name?: string
          onboarding_completed?: boolean
          plan?: string | null
          plan_expires_at?: string | null
          plan_type?: string | null
          status?: string
          tipo_musico?: string | null
          updated_at?: string
          vip_expires_at?: string | null
          vip_notes?: string | null
          whatsapp?: string | null
        }
        Update: {
          cidade?: string | null
          created_at?: string
          email?: string | null
          estado?: string | null
          genero_musical?: string | null
          google_calendar_enabled?: boolean
          google_calendar_status?: string
          google_connected_at?: string | null
          id?: string
          is_vip?: boolean
          name?: string
          onboarding_completed?: boolean
          plan?: string | null
          plan_expires_at?: string | null
          plan_type?: string | null
          status?: string
          tipo_musico?: string | null
          updated_at?: string
          vip_expires_at?: string | null
          vip_notes?: string | null
          whatsapp?: string | null
        }
        Relationships: []
      }
      projects: {
        Row: {
          created_at: string
          cronograma: string | null
          description: string | null
          id: string
          name: string
          referencias: string | null
          roteiro: string | null
          saved_value: number
          total_value: number
          updated_at: string
          user_id: string
          weekly_deposit: number | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          cronograma?: string | null
          description?: string | null
          id?: string
          name: string
          referencias?: string | null
          roteiro?: string | null
          saved_value?: number
          total_value?: number
          updated_at?: string
          user_id: string
          weekly_deposit?: number | null
        }
        Update: {
          created_at?: string
          cronograma?: string | null
          description?: string | null
          id?: string
          name?: string
          referencias?: string | null
          roteiro?: string | null
          saved_value?: number
          total_value?: number
          updated_at?: string
          user_id?: string
          weekly_deposit?: number | null
        }
        Relationships: []
      }
      setlist_songs: {
        Row: {
          created_at: string
          id: string
          posicao: number
          setlist_id: string
          song_id: string
          tom_escolhido: string | null
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          posicao?: number
          setlist_id: string
          song_id: string
          tom_escolhido?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          posicao?: number
          setlist_id?: string
          song_id?: string
          tom_escolhido?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "setlist_songs_setlist_id_fkey"
            columns: ["setlist_id"]
            isOneToOne: false
            referencedRelation: "setlists"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "setlist_songs_song_id_fkey"
            columns: ["song_id"]
            isOneToOne: false
            referencedRelation: "songs"
            referencedColumns: ["id"]
          },
        ]
      }
      setlists: {
        Row: {
          created_at: string
          id: string
          name: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          name: string
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          name?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      show_musicians: {
        Row: {
          cache: number
          created_at: string
          id: string
          instrument: string
          name: string
          paid: boolean
          paid_date: string | null
          show_id: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          cache?: number
          created_at?: string
          id?: string
          instrument?: string
          name: string
          paid?: boolean
          paid_date?: string | null
          show_id: string
          updated_at?: string
          user_id?: string
        }
        Update: {
          cache?: number
          created_at?: string
          id?: string
          instrument?: string
          name?: string
          paid?: boolean
          paid_date?: string | null
          show_id?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "show_musicians_show_id_fkey"
            columns: ["show_id"]
            isOneToOne: false
            referencedRelation: "shows"
            referencedColumns: ["id"]
          },
        ]
      }
      shows: {
        Row: {
          address: string | null
          cache: number
          cash_tracking: boolean
          combustivel: number
          consumacao: number
          contractor: string | null
          created_at: string
          date: string
          deduct_team: boolean
          deposit_amount: number
          deposit_date: string | null
          deposit_received: boolean
          end_time: string | null
          equipamentos: number
          id: string
          km_rodados: number
          local: string
          notes: string | null
          num_musicos: number
          outros_custos: number
          pagamento_musicos: number
          pedagio: number
          realizado: boolean
          roupas: number
          settled: boolean
          settlement_date: string | null
          team_payment_date: string | null
          time: string | null
          tipo: string
          title: string | null
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          address?: string | null
          cache?: number
          cash_tracking?: boolean
          combustivel?: number
          consumacao?: number
          contractor?: string | null
          created_at?: string
          date: string
          deduct_team?: boolean
          deposit_amount?: number
          deposit_date?: string | null
          deposit_received?: boolean
          end_time?: string | null
          equipamentos?: number
          id?: string
          km_rodados?: number
          local: string
          notes?: string | null
          num_musicos?: number
          outros_custos?: number
          pagamento_musicos?: number
          pedagio?: number
          realizado?: boolean
          roupas?: number
          settled?: boolean
          settlement_date?: string | null
          team_payment_date?: string | null
          time?: string | null
          tipo?: string
          title?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          address?: string | null
          cache?: number
          cash_tracking?: boolean
          combustivel?: number
          consumacao?: number
          contractor?: string | null
          created_at?: string
          date?: string
          deduct_team?: boolean
          deposit_amount?: number
          deposit_date?: string | null
          deposit_received?: boolean
          end_time?: string | null
          equipamentos?: number
          id?: string
          km_rodados?: number
          local?: string
          notes?: string | null
          num_musicos?: number
          outros_custos?: number
          pagamento_musicos?: number
          pedagio?: number
          realizado?: boolean
          roupas?: number
          settled?: boolean
          settlement_date?: string | null
          team_payment_date?: string | null
          time?: string | null
          tipo?: string
          title?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      songs: {
        Row: {
          artist: string | null
          cifra_club_link: string | null
          created_at: string
          how_you_play: string | null
          id: string
          notes: string | null
          title: string
          tone: string | null
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          artist?: string | null
          cifra_club_link?: string | null
          created_at?: string
          how_you_play?: string | null
          id?: string
          notes?: string | null
          title: string
          tone?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          artist?: string | null
          cifra_club_link?: string | null
          created_at?: string
          how_you_play?: string | null
          id?: string
          notes?: string | null
          title?: string
          tone?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      statement_import_batches: {
        Row: {
          ai_status: string
          confirmed_at: string | null
          created_at: string
          duplicate_count: number
          error_message: string | null
          file_format: string
          file_name: string
          file_sha256: string
          financial_context: string
          id: string
          imported_count: number
          linked_count: number
          matched_count: number
          own_account_identifier: string | null
          period_end: string | null
          period_start: string | null
          selected_count: number
          status: string
          total_rows: number
          undone_at: string | null
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          ai_status?: string
          confirmed_at?: string | null
          created_at?: string
          duplicate_count?: number
          error_message?: string | null
          file_format: string
          file_name: string
          file_sha256: string
          financial_context?: string
          id?: string
          imported_count?: number
          linked_count?: number
          matched_count?: number
          own_account_identifier?: string | null
          period_end?: string | null
          period_start?: string | null
          selected_count?: number
          status?: string
          total_rows?: number
          undone_at?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          ai_status?: string
          confirmed_at?: string | null
          created_at?: string
          duplicate_count?: number
          error_message?: string | null
          file_format?: string
          file_name?: string
          file_sha256?: string
          financial_context?: string
          id?: string
          imported_count?: number
          linked_count?: number
          matched_count?: number
          own_account_identifier?: string | null
          period_end?: string | null
          period_start?: string | null
          selected_count?: number
          status?: string
          total_rows?: number
          undone_at?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      statement_import_items: {
        Row: {
          amount: number
          batch_id: string
          created_at: string
          description: string
          direction: string
          duplicate_of_item_id: string | null
          external_id: string | null
          fingerprint: string
          id: string
          imported_expense_id: string | null
          imported_income_id: string | null
          is_own_transfer: boolean
          line_number: number
          match_id: string | null
          match_label: string | null
          match_type: string | null
          original_description: string
          status: string
          suggested_category: string
          suggested_context: string
          transaction_date: string
          transfer_pair_id: string | null
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          amount: number
          batch_id: string
          created_at?: string
          description: string
          direction: string
          duplicate_of_item_id?: string | null
          external_id?: string | null
          fingerprint: string
          id?: string
          imported_expense_id?: string | null
          imported_income_id?: string | null
          is_own_transfer?: boolean
          line_number: number
          match_id?: string | null
          match_label?: string | null
          match_type?: string | null
          original_description: string
          status?: string
          suggested_category?: string
          suggested_context?: string
          transaction_date: string
          transfer_pair_id?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          amount?: number
          batch_id?: string
          created_at?: string
          description?: string
          direction?: string
          duplicate_of_item_id?: string | null
          external_id?: string | null
          fingerprint?: string
          id?: string
          imported_expense_id?: string | null
          imported_income_id?: string | null
          is_own_transfer?: boolean
          line_number?: number
          match_id?: string | null
          match_label?: string | null
          match_type?: string | null
          original_description?: string
          status?: string
          suggested_category?: string
          suggested_context?: string
          transaction_date?: string
          transfer_pair_id?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "statement_import_items_batch_id_fkey"
            columns: ["batch_id"]
            isOneToOne: false
            referencedRelation: "statement_import_batches"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "statement_import_items_duplicate_of_item_id_fkey"
            columns: ["duplicate_of_item_id"]
            isOneToOne: false
            referencedRelation: "statement_import_items"
            referencedColumns: ["id"]
          },
        ]
      }
      stripe_coupons: {
        Row: {
          active: boolean
          affiliate: string | null
          code: string
          created_at: string
          description: string | null
          discount_cents: number
          max_uses: number | null
          offer_key: string | null
          stripe_coupon_id: string
          updated_at: string
          used_count: number
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          affiliate?: string | null
          code: string
          created_at?: string
          description?: string | null
          discount_cents: number
          max_uses?: number | null
          offer_key?: string | null
          stripe_coupon_id: string
          updated_at?: string
          used_count?: number
        }
        Update: {
          active?: boolean
          affiliate?: string | null
          code?: string
          created_at?: string
          description?: string | null
          discount_cents?: number
          max_uses?: number | null
          offer_key?: string | null
          stripe_coupon_id?: string
          updated_at?: string
          used_count?: number
        }
        Relationships: [
          {
            foreignKeyName: "stripe_coupons_offer_key_fkey"
            columns: ["offer_key"]
            isOneToOne: false
            referencedRelation: "stripe_offers"
            referencedColumns: ["key"]
          },
        ]
      }
      stripe_offers: {
        Row: {
          active: boolean
          created_at: string
          currency: string
          description: string | null
          highlight: boolean
          interval: string | null
          key: string
          label: string
          mode: string
          plan_label: string
          plan_type: string
          price_cents: number
          sort_order: number
          stripe_price_id: string
          stripe_product_id: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          created_at?: string
          currency?: string
          description?: string | null
          highlight?: boolean
          interval?: string | null
          key: string
          label: string
          mode?: string
          plan_label?: string
          plan_type: string
          price_cents: number
          sort_order?: number
          stripe_price_id: string
          stripe_product_id?: string | null
          updated_at?: string
        }
        Update: {
          active?: boolean
          created_at?: string
          currency?: string
          description?: string | null
          highlight?: boolean
          interval?: string | null
          key?: string
          label?: string
          mode?: string
          plan_label?: string
          plan_type?: string
          price_cents?: number
          sort_order?: number
          stripe_price_id?: string
          stripe_product_id?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      stripe_purchases: {
        Row: {
          affiliate: string | null
          amount_cents: number
          coupon_code: string | null
          created_at: string
          currency: string
          id: string
          offer_key: string | null
          paid_at: string | null
          status: string
          stripe_customer_id: string | null
          stripe_payment_intent: string | null
          stripe_session_id: string | null
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          affiliate?: string | null
          amount_cents: number
          coupon_code?: string | null
          created_at?: string
          currency?: string
          id?: string
          offer_key?: string | null
          paid_at?: string | null
          status?: string
          stripe_customer_id?: string | null
          stripe_payment_intent?: string | null
          stripe_session_id?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          affiliate?: string | null
          amount_cents?: number
          coupon_code?: string | null
          created_at?: string
          currency?: string
          id?: string
          offer_key?: string | null
          paid_at?: string | null
          status?: string
          stripe_customer_id?: string | null
          stripe_payment_intent?: string | null
          stripe_session_id?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "stripe_purchases_offer_key_fkey"
            columns: ["offer_key"]
            isOneToOne: false
            referencedRelation: "stripe_offers"
            referencedColumns: ["key"]
          },
        ]
      }
      user_roles: {
        Row: {
          created_at: string
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id?: string
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      admin_activity_page: {
        Args: { p_offset?: number }
        Returns: {
          last_active_at: string
          user_id: string
        }[]
      }
      admin_module_usage: {
        Args: { p_since: string }
        Returns: {
          accesses: number
          module: string
          users_count: number
        }[]
      }
      admin_set_user_vip: {
        Args: {
          p_expires_at?: string
          p_is_vip: boolean
          p_notes?: string
          p_user_id: string
        }
        Returns: undefined
      }
      admin_usage_logs_page: {
        Args: { p_offset?: number }
        Returns: {
          created_at: string
          event_kind: string
          id: string
          module: string
          user_id: string
        }[]
      }
      confirm_statement_import: {
        Args: { p_batch_id: string; p_items: Json; p_user_id: string }
        Returns: Json
      }
      delete_financial_goal: { Args: { p_goal_id: string }; Returns: undefined }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      is_admin: { Args: { _user_id: string }; Returns: boolean }
      move_financial_goal: {
        Args: { p_goal_id: string; p_tipo: string; p_valor: number }
        Returns: number
      }
      move_piggy_bank: {
        Args: { p_bank_id: string; p_tipo: string; p_valor: number }
        Returns: number
      }
      record_app_usage: {
        Args: { p_event_kind?: string; p_module?: string }
        Returns: undefined
      }
      record_coupon_use: { Args: { p_code: string }; Returns: undefined }
      reset_user_data: { Args: { p_email: string }; Returns: undefined }
      undo_statement_import: {
        Args: { p_batch_id: string; p_user_id: string }
        Returns: Json
      }
    }
    Enums: {
      app_role: "owner" | "admin" | "user"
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
  public: {
    Enums: {
      app_role: ["owner", "admin", "user"],
    },
  },
} as const
