export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[];

export type Database = {
  __InternalSupabase: {
    PostgrestVersion: "14.5";
  };
  public: {
    Tables: {
      medication_requests: {
        Row: {
          id: string;
          user_id: string | null;
          session_id: string | null;
          subscription_id: string | null;
          payment_id: string | null;
          stripe_invoice_id: string | null;
          medicine_id: string | null;
          variant_id: string | null;
          package_id: string | null;
          provider_id: string | null;
          kind: string;
          status: string;
          requires_consultation: boolean;
          tracking_number: string | null;
          billing_period_end: string | null;
          decision_by: string | null;
          decision_at: string | null;
          decision_note: string | null;
          stripe_refund_id: string | null;
          life_file_order_id: string | null;
          life_file_status: string | null;
          life_file_error: string | null;
          life_file_pharmacy_id: string | null;
          life_file_submitted_at: string | null;
          plan_change_token: string | null;
          plan_change_deadline: string | null;
          plan_change_delta_cents: number | null;
          previous_medicine_id: string | null;
          previous_variant_id: string | null;
          previous_package_id: string | null;
          renewal_checkin_id: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          user_id?: string | null;
          session_id?: string | null;
          subscription_id?: string | null;
          payment_id?: string | null;
          stripe_invoice_id?: string | null;
          medicine_id?: string | null;
          variant_id?: string | null;
          package_id?: string | null;
          provider_id?: string | null;
          kind?: string;
          status?: string;
          requires_consultation?: boolean;
          tracking_number?: string | null;
          billing_period_end?: string | null;
          decision_by?: string | null;
          decision_at?: string | null;
          decision_note?: string | null;
          stripe_refund_id?: string | null;
          life_file_order_id?: string | null;
          life_file_status?: string | null;
          life_file_error?: string | null;
          life_file_pharmacy_id?: string | null;
          life_file_submitted_at?: string | null;
          plan_change_token?: string | null;
          plan_change_deadline?: string | null;
          plan_change_delta_cents?: number | null;
          previous_medicine_id?: string | null;
          previous_variant_id?: string | null;
          previous_package_id?: string | null;
          renewal_checkin_id?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string | null;
          session_id?: string | null;
          subscription_id?: string | null;
          payment_id?: string | null;
          stripe_invoice_id?: string | null;
          medicine_id?: string | null;
          variant_id?: string | null;
          package_id?: string | null;
          provider_id?: string | null;
          kind?: string;
          status?: string;
          requires_consultation?: boolean;
          tracking_number?: string | null;
          billing_period_end?: string | null;
          decision_by?: string | null;
          decision_at?: string | null;
          decision_note?: string | null;
          stripe_refund_id?: string | null;
          life_file_order_id?: string | null;
          life_file_status?: string | null;
          life_file_error?: string | null;
          life_file_pharmacy_id?: string | null;
          life_file_submitted_at?: string | null;
          plan_change_token?: string | null;
          plan_change_deadline?: string | null;
          plan_change_delta_cents?: number | null;
          previous_medicine_id?: string | null;
          previous_variant_id?: string | null;
          previous_package_id?: string | null;
          renewal_checkin_id?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      medication_request_events: {
        Row: {
          id: string;
          request_id: string;
          status: string;
          note: string | null;
          actor_role: string;
          created_by: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          request_id: string;
          status: string;
          note?: string | null;
          actor_role?: string;
          created_by?: string | null;
          created_at?: string;
        };
        Update: {
          id?: string;
          request_id?: string;
          status?: string;
          note?: string | null;
          actor_role?: string;
          created_by?: string | null;
          created_at?: string;
        };
        Relationships: [];
      };
      additional_payments: {
        Row: {
          id: string;
          request_id: string;
          user_id: string | null;
          amount_cents: number;
          currency: string;
          reason: string | null;
          from_package_id: string | null;
          to_package_id: string | null;
          status: string;
          stripe_payment_intent_id: string | null;
          stripe_invoice_id: string | null;
          stripe_checkout_session_id: string | null;
          paid_at: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          request_id: string;
          user_id?: string | null;
          amount_cents: number;
          currency?: string;
          reason?: string | null;
          from_package_id?: string | null;
          to_package_id?: string | null;
          status?: string;
          stripe_payment_intent_id?: string | null;
          stripe_invoice_id?: string | null;
          stripe_checkout_session_id?: string | null;
          paid_at?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          request_id?: string;
          user_id?: string | null;
          amount_cents?: number;
          currency?: string;
          reason?: string | null;
          from_package_id?: string | null;
          to_package_id?: string | null;
          status?: string;
          stripe_payment_intent_id?: string | null;
          stripe_invoice_id?: string | null;
          stripe_checkout_session_id?: string | null;
          paid_at?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      prescriptions: {
        Row: {
          id: string;
          request_id: string;
          user_id: string | null;
          provider_id: string | null;
          medicine_id: string | null;
          variant_id: string | null;
          package_id: string | null;
          medicine_name: string;
          directions: string | null;
          status: string;
          document_url: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          request_id: string;
          user_id?: string | null;
          provider_id?: string | null;
          medicine_id?: string | null;
          variant_id?: string | null;
          package_id?: string | null;
          medicine_name: string;
          directions?: string | null;
          status?: string;
          document_url?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          request_id?: string;
          user_id?: string | null;
          provider_id?: string | null;
          medicine_id?: string | null;
          variant_id?: string | null;
          package_id?: string | null;
          medicine_name?: string;
          directions?: string | null;
          status?: string;
          document_url?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      providers: {
        Row: {
          id: string;
          is_active: boolean;
          is_default: boolean;
          state: string | null;
          license_states: string[];
          practice_states: string[];
          specialty: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id: string;
          is_active?: boolean;
          is_default?: boolean;
          state?: string | null;
          license_states?: string[];
          practice_states?: string[];
          specialty?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          is_active?: boolean;
          is_default?: boolean;
          state?: string | null;
          license_states?: string[];
          practice_states?: string[];
          specialty?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      intake_session_categories: {
        Row: {
          session_id: string;
          category_id: string;
          created_at: string;
        };
        Insert: {
          session_id: string;
          category_id: string;
          created_at?: string;
        };
        Update: {
          session_id?: string;
          category_id?: string;
          created_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "intake_session_categories_category_id_fkey";
            columns: ["category_id"];
            isOneToOne: false;
            referencedRelation: "medication_categories";
            referencedColumns: ["id"];
          },
        ];
      };
      intake_session_eligibility_results: {
        Row: {
          id: string;
          session_id: string;
          medicine_id: string | null;
          result: Database["public"]["Enums"]["eligibility_result"];
          reason: string | null;
          evaluated_at: string;
        };
        Insert: {
          id?: string;
          session_id: string;
          medicine_id?: string | null;
          result: Database["public"]["Enums"]["eligibility_result"];
          reason?: string | null;
          evaluated_at?: string;
        };
        Update: {
          id?: string;
          session_id?: string;
          medicine_id?: string | null;
          result?: Database["public"]["Enums"]["eligibility_result"];
          reason?: string | null;
          evaluated_at?: string;
        };
        Relationships: [];
      };
      intake_session_medicines: {
        Row: {
          session_id: string;
          category_id: string;
          medicine_id: string;
          package_id: string | null;
          variant_id: string | null;
          is_primary: boolean;
          created_at: string;
        };
        Insert: {
          session_id: string;
          category_id: string;
          medicine_id: string;
          package_id?: string | null;
          variant_id?: string | null;
          is_primary?: boolean;
          created_at?: string;
        };
        Update: {
          session_id?: string;
          category_id?: string;
          medicine_id?: string;
          package_id?: string | null;
          variant_id?: string | null;
          is_primary?: boolean;
          created_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "intake_session_medicines_medicine_id_fkey";
            columns: ["medicine_id"];
            isOneToOne: false;
            referencedRelation: "medicines";
            referencedColumns: ["id"];
          },
        ];
      };
      intake_session_questionnaire_responses: {
        Row: {
          id: string;
          session_id: string;
          medicine_id: string | null;
          question_id: string;
          answer_text: string | null;
          answer_number: number | null;
          answer_boolean: boolean | null;
          answer_option_ids: string[];
          created_at: string;
        };
        Insert: {
          id?: string;
          session_id: string;
          medicine_id?: string | null;
          question_id: string;
          answer_text?: string | null;
          answer_number?: number | null;
          answer_boolean?: boolean | null;
          answer_option_ids?: string[];
          created_at?: string;
        };
        Update: {
          id?: string;
          session_id?: string;
          medicine_id?: string | null;
          question_id?: string;
          answer_text?: string | null;
          answer_number?: number | null;
          answer_boolean?: boolean | null;
          answer_option_ids?: string[];
          created_at?: string;
        };
        Relationships: [];
      };
      email_reminders: {
        Row: {
          id: string;
          reminder_type: string;
          target_id: string;
          period_key: string;
          sent_at: string;
        };
        Insert: {
          id?: string;
          reminder_type: string;
          target_id: string;
          period_key?: string;
          sent_at?: string;
        };
        Update: {
          id?: string;
          reminder_type?: string;
          target_id?: string;
          period_key?: string;
          sent_at?: string;
        };
        Relationships: [];
      };
      intake_sessions: {
        Row: {
          id: string;
          session_token: string;
          state_code: string | null;
          sex: Database["public"]["Enums"]["sex_type"] | null;
          dob: string | null;
          height_cm: number | null;
          weight_kg: number | null;
          full_name: string | null;
          email: string | null;
          phone: string | null;
          phone_country_code: string | null;
          street_address: string | null;
          apartment: string | null;
          city: string | null;
          postal_code: string | null;
          billing_same_as_shipping: boolean;
          billing_street_address: string | null;
          billing_apartment: string | null;
          billing_city: string | null;
          billing_state_code: string | null;
          billing_postal_code: string | null;
          sms_consent: boolean;
          marketing_consent: boolean;
          selected_plan_id: string | null;
          status: Database["public"]["Enums"]["intake_session_status"];
          claimed_by_user_id: string | null;
          created_at: string;
          updated_at: string;
          expires_at: string;
          stripe_customer_id: string | null;
          stripe_subscription_id: string | null;
        };
        Insert: {
          id?: string;
          session_token: string;
          state_code?: string | null;
          sex?: Database["public"]["Enums"]["sex_type"] | null;
          dob?: string | null;
          height_cm?: number | null;
          weight_kg?: number | null;
          full_name?: string | null;
          email?: string | null;
          phone?: string | null;
          phone_country_code?: string | null;
          street_address?: string | null;
          apartment?: string | null;
          city?: string | null;
          postal_code?: string | null;
          billing_same_as_shipping?: boolean;
          billing_street_address?: string | null;
          billing_apartment?: string | null;
          billing_city?: string | null;
          billing_state_code?: string | null;
          billing_postal_code?: string | null;
          sms_consent?: boolean;
          marketing_consent?: boolean;
          selected_plan_id?: string | null;
          status?: Database["public"]["Enums"]["intake_session_status"];
          claimed_by_user_id?: string | null;
          created_at?: string;
          updated_at?: string;
          expires_at?: string;
          stripe_customer_id?: string | null;
          stripe_subscription_id?: string | null;
        };
        Update: {
          id?: string;
          session_token?: string;
          state_code?: string | null;
          sex?: Database["public"]["Enums"]["sex_type"] | null;
          dob?: string | null;
          height_cm?: number | null;
          weight_kg?: number | null;
          full_name?: string | null;
          email?: string | null;
          phone?: string | null;
          phone_country_code?: string | null;
          street_address?: string | null;
          apartment?: string | null;
          city?: string | null;
          postal_code?: string | null;
          billing_same_as_shipping?: boolean;
          billing_street_address?: string | null;
          billing_apartment?: string | null;
          billing_city?: string | null;
          billing_state_code?: string | null;
          billing_postal_code?: string | null;
          sms_consent?: boolean;
          marketing_consent?: boolean;
          selected_plan_id?: string | null;
          status?: Database["public"]["Enums"]["intake_session_status"];
          claimed_by_user_id?: string | null;
          created_at?: string;
          updated_at?: string;
          expires_at?: string;
          stripe_customer_id?: string | null;
          stripe_subscription_id?: string | null;
        };
        Relationships: [];
      };
      medication_categories: {
        Row: {
          id: string;
          slug: string;
          name: string;
          tagline: string | null;
          description: string | null;
          icon: string | null;
          image_url: string | null;
          eligibility_rules: Json;
          sort_order: number;
          is_active: boolean;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          slug: string;
          name: string;
          tagline?: string | null;
          description?: string | null;
          icon?: string | null;
          image_url?: string | null;
          eligibility_rules?: Json;
          sort_order?: number;
          is_active?: boolean;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          slug?: string;
          name?: string;
          tagline?: string | null;
          description?: string | null;
          icon?: string | null;
          image_url?: string | null;
          eligibility_rules?: Json;
          sort_order?: number;
          is_active?: boolean;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      medication_category_medicines: {
        Row: {
          category_id: string;
          medicine_id: string;
          sort_order: number;
          created_at: string;
        };
        Insert: {
          category_id: string;
          medicine_id: string;
          sort_order?: number;
          created_at?: string;
        };
        Update: {
          category_id?: string;
          medicine_id?: string;
          sort_order?: number;
          created_at?: string;
        };
        Relationships: [];
      };
      medication_relationships: {
        Row: {
          id: string;
          medicine_a_id: string;
          medicine_b_id: string;
          relationship: Database["public"]["Enums"]["medication_relationship"];
          reason: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          medicine_a_id: string;
          medicine_b_id: string;
          relationship: Database["public"]["Enums"]["medication_relationship"];
          reason?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          medicine_a_id?: string;
          medicine_b_id?: string;
          relationship?: Database["public"]["Enums"]["medication_relationship"];
          reason?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      medicines: {
        Row: {
          id: string;
          name: string;
          short_description: string;
          long_description: string | null;
          image_url: string | null;
          from_price_cents: number | null;
          status: Database["public"]["Enums"]["medicine_status"];
          important_info: Json;
          notice_text: string | null;
          sort_order: number;
          is_active: boolean;
          shop_only: boolean;
          skip_consultation_form: boolean;
          created_at: string;
          updated_at: string;
          requires_questionnaire: boolean;
          requires_consultation: boolean;
          requires_followup: boolean;
          stripe_product_id: string | null;
        };
        Insert: {
          id?: string;
          name: string;
          short_description: string;
          long_description?: string | null;
          image_url?: string | null;
          from_price_cents?: number | null;
          status?: Database["public"]["Enums"]["medicine_status"];
          important_info?: Json;
          notice_text?: string | null;
          sort_order?: number;
          is_active?: boolean;
          shop_only?: boolean;
          skip_consultation_form?: boolean;
          created_at?: string;
          updated_at?: string;
          requires_questionnaire?: boolean;
          requires_consultation?: boolean;
          requires_followup?: boolean;
          stripe_product_id?: string | null;
        };
        Update: {
          id?: string;
          name?: string;
          short_description?: string;
          long_description?: string | null;
          image_url?: string | null;
          from_price_cents?: number | null;
          status?: Database["public"]["Enums"]["medicine_status"];
          important_info?: Json;
          notice_text?: string | null;
          sort_order?: number;
          is_active?: boolean;
          shop_only?: boolean;
          skip_consultation_form?: boolean;
          created_at?: string;
          updated_at?: string;
          requires_questionnaire?: boolean;
          requires_consultation?: boolean;
          requires_followup?: boolean;
          stripe_product_id?: string | null;
        };
        Relationships: [];
      };
      notifications: {
        Row: {
          id: string;
          user_id: string;
          type: string;
          title: string;
          body: string | null;
          link: string | null;
          entity_id: string | null;
          read_at: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          type: string;
          title: string;
          body?: string | null;
          link?: string | null;
          entity_id?: string | null;
          read_at?: string | null;
          created_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          type?: string;
          title?: string;
          body?: string | null;
          link?: string | null;
          entity_id?: string | null;
          read_at?: string | null;
          created_at?: string;
        };
        Relationships: [];
      };
      packages: {
        Row: {
          id: string;
          medicine_id: string;
          name: string;
          duration_months: number;
          original_price: number;
          price: number;
          is_most_popular: boolean;
          features: Json;
          clinical_note: string | null;
          sort_order: number;
          is_active: boolean;
          created_at: string;
          updated_at: string;
          stripe_price_id: string | null;
          variant_id: string | null;
        };
        Insert: {
          id?: string;
          medicine_id: string;
          name: string;
          duration_months: number;
          original_price?: number;
          price?: number;
          is_most_popular?: boolean;
          features?: Json;
          clinical_note?: string | null;
          sort_order?: number;
          is_active?: boolean;
          created_at?: string;
          updated_at?: string;
          stripe_price_id?: string | null;
          variant_id?: string | null;
        };
        Update: {
          id?: string;
          medicine_id?: string;
          name?: string;
          duration_months?: number;
          original_price?: number;
          price?: number;
          is_most_popular?: boolean;
          features?: Json;
          clinical_note?: string | null;
          sort_order?: number;
          is_active?: boolean;
          created_at?: string;
          updated_at?: string;
          stripe_price_id?: string | null;
          variant_id?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "packages_medicine_id_fkey";
            columns: ["medicine_id"];
            isOneToOne: false;
            referencedRelation: "medicines";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "packages_variant_id_fkey";
            columns: ["variant_id"];
            isOneToOne: false;
            referencedRelation: "medicine_variants";
            referencedColumns: ["id"];
          },
        ];
      };
      medicine_variants: {
        Row: {
          id: string;
          medicine_id: string;
          name: string;
          from_price_cents: number | null;
          sort_order: number;
          is_active: boolean;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          medicine_id: string;
          name: string;
          from_price_cents?: number | null;
          sort_order?: number;
          is_active?: boolean;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          medicine_id?: string;
          name?: string;
          from_price_cents?: number | null;
          sort_order?: number;
          is_active?: boolean;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      payments: {
        Row: {
          id: string;
          session_id: string | null;
          user_id: string | null;
          plan_id: string | null;
          stripe_subscription_id: string | null;
          stripe_invoice_id: string | null;
          stripe_payment_intent_id: string | null;
          stripe_customer_id: string | null;
          amount_cents: number;
          currency: string;
          status: string;
          raw_event: Json | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          session_id?: string | null;
          user_id?: string | null;
          plan_id?: string | null;
          stripe_subscription_id?: string | null;
          stripe_invoice_id?: string | null;
          stripe_payment_intent_id?: string | null;
          stripe_customer_id?: string | null;
          amount_cents: number;
          currency?: string;
          status?: string;
          raw_event?: Json | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          session_id?: string | null;
          user_id?: string | null;
          plan_id?: string | null;
          stripe_subscription_id?: string | null;
          stripe_invoice_id?: string | null;
          stripe_payment_intent_id?: string | null;
          stripe_customer_id?: string | null;
          amount_cents?: number;
          currency?: string;
          status?: string;
          raw_event?: Json | null;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      refund_requests: {
        Row: {
          id: string;
          user_id: string | null;
          payment_id: string;
          subscription_id: string | null;
          amount_cents: number;
          reason: string | null;
          status: string;
          admin_note: string | null;
          stripe_refund_id: string | null;
          reviewed_by: string | null;
          reviewed_at: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          user_id?: string | null;
          payment_id: string;
          subscription_id?: string | null;
          amount_cents: number;
          reason?: string | null;
          status?: string;
          admin_note?: string | null;
          stripe_refund_id?: string | null;
          reviewed_by?: string | null;
          reviewed_at?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string | null;
          payment_id?: string;
          subscription_id?: string | null;
          amount_cents?: number;
          reason?: string | null;
          status?: string;
          admin_note?: string | null;
          stripe_refund_id?: string | null;
          reviewed_by?: string | null;
          reviewed_at?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      stripe_events: {
        Row: {
          id: string;
          stripe_event_id: string;
          type: string;
          payload: Json;
          received_at: string;
        };
        Insert: {
          id?: string;
          stripe_event_id: string;
          type: string;
          payload: Json;
          received_at?: string;
        };
        Update: {
          id?: string;
          stripe_event_id?: string;
          type?: string;
          payload?: Json;
          received_at?: string;
        };
        Relationships: [];
      };
      subscriptions: {
        Row: {
          id: string;
          user_id: string | null;
          session_id: string | null;
          stripe_subscription_id: string;
          stripe_customer_id: string | null;
          stripe_price_id: string | null;
          package_id: string | null;
          medicine_id: string | null;
          status: string;
          current_period_end: string | null;
          cancel_at_period_end: boolean;
          checkout_group_id: string | null;
          is_checkout_primary: boolean;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          user_id?: string | null;
          session_id?: string | null;
          stripe_subscription_id: string;
          stripe_customer_id?: string | null;
          stripe_price_id?: string | null;
          package_id?: string | null;
          medicine_id?: string | null;
          status?: string;
          current_period_end?: string | null;
          cancel_at_period_end?: boolean;
          checkout_group_id?: string | null;
          is_checkout_primary?: boolean;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string | null;
          session_id?: string | null;
          stripe_subscription_id?: string;
          stripe_customer_id?: string | null;
          stripe_price_id?: string | null;
          package_id?: string | null;
          medicine_id?: string | null;
          status?: string;
          current_period_end?: string | null;
          cancel_at_period_end?: boolean;
          checkout_group_id?: string | null;
          is_checkout_primary?: boolean;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "subscriptions_medicine_id_fkey";
            columns: ["medicine_id"];
            isOneToOne: false;
            referencedRelation: "medicines";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "subscriptions_package_id_fkey";
            columns: ["package_id"];
            isOneToOne: false;
            referencedRelation: "packages";
            referencedColumns: ["id"];
          },
        ];
      };
      subscription_cancellation_feedback: {
        Row: {
          id: string;
          user_id: string;
          subscription_id: string;
          stripe_subscription_id: string;
          reasons: string[];
          other_text: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          subscription_id: string;
          stripe_subscription_id: string;
          reasons: string[];
          other_text?: string | null;
          created_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          subscription_id?: string;
          stripe_subscription_id?: string;
          reasons?: string[];
          other_text?: string | null;
          created_at?: string;
        };
        Relationships: [];
      };
      portal_offers: {
        Row: {
          id: string;
          promo_code_id: string | null;
          headline: string;
          badge_text: string | null;
          cta_label: string;
          cta_href: string;
          is_active: boolean;
          starts_at: string | null;
          ends_at: string | null;
          sort_order: number;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          promo_code_id?: string | null;
          headline: string;
          badge_text?: string | null;
          cta_label?: string;
          cta_href?: string;
          is_active?: boolean;
          starts_at?: string | null;
          ends_at?: string | null;
          sort_order?: number;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          promo_code_id?: string | null;
          headline?: string;
          badge_text?: string | null;
          cta_label?: string;
          cta_href?: string;
          is_active?: boolean;
          starts_at?: string | null;
          ends_at?: string | null;
          sort_order?: number;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "portal_offers_promo_code_id_fkey";
            columns: ["promo_code_id"];
            isOneToOne: false;
            referencedRelation: "promo_codes";
            referencedColumns: ["id"];
          },
        ];
      };
      patient_feedback: {
        Row: {
          id: string;
          user_id: string | null;
          email: string | null;
          full_name: string | null;
          category: string;
          message: string;
          page_path: string | null;
          status: string;
          updated_at: string;
          resolved_at: string | null;
          created_at: string;
          intake_session_id: string | null;
        };
        Insert: {
          id?: string;
          user_id?: string | null;
          email?: string | null;
          full_name?: string | null;
          category: string;
          message: string;
          page_path?: string | null;
          status?: string;
          updated_at?: string;
          resolved_at?: string | null;
          created_at?: string;
          intake_session_id?: string | null;
        };
        Update: {
          id?: string;
          user_id?: string | null;
          email?: string | null;
          full_name?: string | null;
          category?: string;
          message?: string;
          page_path?: string | null;
          status?: string;
          updated_at?: string;
          resolved_at?: string | null;
          created_at?: string;
          intake_session_id?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "patient_feedback_intake_session_id_fkey";
            columns: ["intake_session_id"];
            isOneToOne: false;
            referencedRelation: "intake_sessions";
            referencedColumns: ["id"];
          },
        ];
      };
      patient_feedback_replies: {
        Row: {
          id: string;
          feedback_id: string;
          author_role: string;
          author_user_id: string | null;
          body: string;
          created_at: string;
        };
        Insert: {
          id?: string;
          feedback_id: string;
          author_role: string;
          author_user_id?: string | null;
          body: string;
          created_at?: string;
        };
        Update: {
          id?: string;
          feedback_id?: string;
          author_role?: string;
          author_user_id?: string | null;
          body?: string;
          created_at?: string;
        };
        Relationships: [];
      };
      push_subscriptions: {
        Row: {
          id: string;
          user_id: string;
          endpoint: string;
          p256dh: string;
          auth_key: string;
          user_agent: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          endpoint: string;
          p256dh: string;
          auth_key: string;
          user_agent?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          endpoint?: string;
          p256dh?: string;
          auth_key?: string;
          user_agent?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      patient_consultations: {
        Row: {
          id: string;
          user_id: string;
          subscription_id: string;
          qb_user_id: number;
          qb_appointment_id: string;
          qb_dialog_id: string | null;
          started_at: string;
          ended_at: string | null;
          form_submitted: boolean;
          form_submission_id: string | null;
          form_submitted_at: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          subscription_id: string;
          qb_user_id: number;
          qb_appointment_id: string;
          qb_dialog_id?: string | null;
          started_at?: string;
          ended_at?: string | null;
          form_submitted?: boolean;
          form_submission_id?: string | null;
          form_submitted_at?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          subscription_id?: string;
          qb_user_id?: number;
          qb_appointment_id?: string;
          qb_dialog_id?: string | null;
          started_at?: string;
          ended_at?: string | null;
          form_submitted?: boolean;
          form_submission_id?: string | null;
          form_submitted_at?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "patient_consultations_subscription_id_fkey";
            columns: ["subscription_id"];
            isOneToOne: true;
            referencedRelation: "subscriptions";
            referencedColumns: ["id"];
          },
        ];
      };
      promo_codes: {
        Row: {
          id: string;
          code: string;
          stripe_coupon_id: string | null;
          stripe_promotion_code_id: string | null;
          discount_type: string;
          percent_off: number | null;
          amount_off_cents: number | null;
          currency: string;
          duration: string;
          duration_in_months: number | null;
          max_redemptions: number | null;
          redeem_by: string | null;
          is_active: boolean;
          auto_apply: boolean;
          times_redeemed: number;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          code: string;
          stripe_coupon_id?: string | null;
          stripe_promotion_code_id?: string | null;
          discount_type: string;
          percent_off?: number | null;
          amount_off_cents?: number | null;
          currency?: string;
          duration?: string;
          duration_in_months?: number | null;
          max_redemptions?: number | null;
          redeem_by?: string | null;
          is_active?: boolean;
          auto_apply?: boolean;
          times_redeemed?: number;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          code?: string;
          stripe_coupon_id?: string | null;
          stripe_promotion_code_id?: string | null;
          discount_type?: string;
          percent_off?: number | null;
          amount_off_cents?: number | null;
          currency?: string;
          duration?: string;
          duration_in_months?: number | null;
          max_redemptions?: number | null;
          redeem_by?: string | null;
          is_active?: boolean;
          auto_apply?: boolean;
          times_redeemed?: number;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      shop_checkout_events: {
        Row: {
          id: string;
          order_id: string;
          event_type: string;
          payload: Json;
          created_at: string;
        };
        Insert: {
          id?: string;
          order_id: string;
          event_type: string;
          payload?: Json;
          created_at?: string;
        };
        Update: {
          id?: string;
          order_id?: string;
          event_type?: string;
          payload?: Json;
          created_at?: string;
        };
        Relationships: [];
      };
      shop_checkout_order_items: {
        Row: {
          id: string;
          order_id: string;
          medicine_id: string;
          package_id: string | null;
          name: string;
          description: string;
          image_url: string | null;
          quantity: number;
          unit_price: number;
          line_total: number;
          created_at: string;
        };
        Insert: {
          id?: string;
          order_id: string;
          medicine_id: string;
          package_id?: string | null;
          name: string;
          description: string;
          image_url?: string | null;
          quantity?: number;
          unit_price: number;
          line_total: number;
          created_at?: string;
        };
        Update: {
          id?: string;
          order_id?: string;
          medicine_id?: string;
          package_id?: string | null;
          name?: string;
          description?: string;
          image_url?: string | null;
          quantity?: number;
          unit_price?: number;
          line_total?: number;
          created_at?: string;
        };
        Relationships: [];
      };
      shop_checkout_orders: {
        Row: {
          id: string;
          user_id: string;
          medicine_id: string;
          selected_package_id: string | null;
          selected_plan_code: string;
          payment_method_code: string;
          promo_code: string | null;
          promo_savings: number;
          subtotal: number;
          shipping: number;
          consultation: number;
          total: number;
          status: string;
          created_at: string;
          updated_at: string;
          stripe_subscription_id: string | null;
          stripe_invoice_id: string | null;
          stripe_payment_intent_id: string | null;
        };
        Insert: {
          id?: string;
          user_id: string;
          medicine_id: string;
          selected_package_id?: string | null;
          selected_plan_code: string;
          payment_method_code: string;
          promo_code?: string | null;
          promo_savings?: number;
          subtotal: number;
          shipping?: number;
          consultation?: number;
          total: number;
          status?: string;
          created_at?: string;
          updated_at?: string;
          stripe_subscription_id?: string | null;
          stripe_invoice_id?: string | null;
          stripe_payment_intent_id?: string | null;
        };
        Update: {
          id?: string;
          user_id?: string;
          medicine_id?: string;
          selected_package_id?: string | null;
          selected_plan_code?: string;
          payment_method_code?: string;
          promo_code?: string | null;
          promo_savings?: number;
          subtotal?: number;
          shipping?: number;
          consultation?: number;
          total?: number;
          status?: string;
          created_at?: string;
          updated_at?: string;
          stripe_subscription_id?: string | null;
          stripe_invoice_id?: string | null;
          stripe_payment_intent_id?: string | null;
        };
        Relationships: [];
      };
      profiles: {
        Row: {
          id: string;
          full_name: string;
          phone: string | null;
          phone_country_code: string | null;
          dob: string | null;
          email: string;
          avatar_url: string | null;
          street_address: string | null;
          apartment: string | null;
          city: string | null;
          state_code: string | null;
          postal_code: string | null;
          country: string | null;
          sms_consent: boolean;
          marketing_consent: boolean;
          sex: Database["public"]["Enums"]["sex_type"] | null;
          created_at: string;
          updated_at: string;
          stripe_customer_id: string | null;
          referral_code: string | null;
        };
        Insert: {
          id: string;
          full_name: string;
          phone?: string | null;
          phone_country_code?: string | null;
          dob?: string | null;
          email: string;
          avatar_url?: string | null;
          street_address?: string | null;
          apartment?: string | null;
          city?: string | null;
          state_code?: string | null;
          postal_code?: string | null;
          country?: string | null;
          sms_consent?: boolean;
          marketing_consent?: boolean;
          sex?: Database["public"]["Enums"]["sex_type"] | null;
          created_at?: string;
          updated_at?: string;
          stripe_customer_id?: string | null;
          referral_code?: string | null;
        };
        Update: {
          id?: string;
          full_name?: string;
          phone?: string | null;
          phone_country_code?: string | null;
          dob?: string | null;
          email?: string;
          avatar_url?: string | null;
          street_address?: string | null;
          apartment?: string | null;
          city?: string | null;
          state_code?: string | null;
          postal_code?: string | null;
          country?: string | null;
          sms_consent?: boolean;
          marketing_consent?: boolean;
          sex?: Database["public"]["Enums"]["sex_type"] | null;
          created_at?: string;
          updated_at?: string;
          stripe_customer_id?: string | null;
          referral_code?: string | null;
        };
        Relationships: [];
      };
      referrals: {
        Row: {
          id: string;
          referrer_user_id: string;
          referred_user_id: string | null;
          code: string;
          status: string;
          reward_cents: number;
          stripe_balance_txn_id: string | null;
          created_at: string;
          converted_at: string | null;
        };
        Insert: {
          id?: string;
          referrer_user_id: string;
          referred_user_id?: string | null;
          code: string;
          status?: string;
          reward_cents?: number;
          stripe_balance_txn_id?: string | null;
          created_at?: string;
          converted_at?: string | null;
        };
        Update: {
          id?: string;
          referrer_user_id?: string;
          referred_user_id?: string | null;
          code?: string;
          status?: string;
          reward_cents?: number;
          stripe_balance_txn_id?: string | null;
          created_at?: string;
          converted_at?: string | null;
        };
        Relationships: [];
      };
      questionnaire_categories: {
        Row: {
          questionnaire_id: string;
          category_id: string;
          created_at: string;
        };
        Insert: {
          questionnaire_id: string;
          category_id: string;
          created_at?: string;
        };
        Update: {
          questionnaire_id?: string;
          category_id?: string;
          created_at?: string;
        };
        Relationships: [];
      };
      questionnaire_question_options: {
        Row: {
          id: string;
          question_id: string;
          label: string;
          value: string | null;
          sort_order: number;
          is_disqualifying: boolean;
          created_at: string;
        };
        Insert: {
          id?: string;
          question_id: string;
          label: string;
          value?: string | null;
          sort_order?: number;
          is_disqualifying?: boolean;
          created_at?: string;
        };
        Update: {
          id?: string;
          question_id?: string;
          label?: string;
          value?: string | null;
          sort_order?: number;
          is_disqualifying?: boolean;
          created_at?: string;
        };
        Relationships: [];
      };
      questionnaire_questions: {
        Row: {
          id: string;
          questionnaire_id: string;
          prompt: string;
          description: string | null;
          question_type: Database["public"]["Enums"]["q_question_type"];
          is_required: boolean;
          sort_order: number;
          disqualify_rules: Json;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          questionnaire_id: string;
          prompt: string;
          description?: string | null;
          question_type: Database["public"]["Enums"]["q_question_type"];
          is_required?: boolean;
          sort_order?: number;
          disqualify_rules?: Json;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          questionnaire_id?: string;
          prompt?: string;
          description?: string | null;
          question_type?: Database["public"]["Enums"]["q_question_type"];
          is_required?: boolean;
          sort_order?: number;
          disqualify_rules?: Json;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      questionnaires: {
        Row: {
          id: string;
          name: string;
          description: string | null;
          is_active: boolean;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          name: string;
          description?: string | null;
          is_active?: boolean;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          name?: string;
          description?: string | null;
          is_active?: boolean;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      renewal_checkins: {
        Row: {
          id: string;
          user_id: string;
          subscription_id: string;
          medicine_id: string | null;
          period_end: string;
          feeling: string;
          side_effects: string;
          medical_changes: string;
          continue_treatment: boolean;
          summary: string;
          weight_kg: number | null;
          height_cm: number | null;
          bmi: number | null;
          baseline_weight_kg: number | null;
          baseline_bmi: number | null;
          previous_weight_kg: number | null;
          previous_bmi: number | null;
          submitted_at: string;
          consumed_at: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          subscription_id: string;
          medicine_id?: string | null;
          period_end: string;
          feeling: string;
          side_effects: string;
          medical_changes: string;
          continue_treatment: boolean;
          summary: string;
          weight_kg?: number | null;
          height_cm?: number | null;
          bmi?: number | null;
          baseline_weight_kg?: number | null;
          baseline_bmi?: number | null;
          previous_weight_kg?: number | null;
          previous_bmi?: number | null;
          submitted_at?: string;
          consumed_at?: string | null;
          created_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          subscription_id?: string;
          medicine_id?: string | null;
          period_end?: string;
          feeling?: string;
          side_effects?: string;
          medical_changes?: string;
          continue_treatment?: boolean;
          summary?: string;
          weight_kg?: number | null;
          height_cm?: number | null;
          bmi?: number | null;
          baseline_weight_kg?: number | null;
          baseline_bmi?: number | null;
          previous_weight_kg?: number | null;
          previous_bmi?: number | null;
          submitted_at?: string;
          consumed_at?: string | null;
          created_at?: string;
        };
        Relationships: [];
      };
      wallet_transactions: {
        Row: {
          id: string;
          user_id: string;
          amount_cents: number;
          type: string;
          description: string | null;
          referral_id: string | null;
          stripe_invoice_id: string | null;
          created_by: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          amount_cents: number;
          type: string;
          description?: string | null;
          referral_id?: string | null;
          stripe_invoice_id?: string | null;
          created_by?: string | null;
          created_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          amount_cents?: number;
          type?: string;
          description?: string | null;
          referral_id?: string | null;
          stripe_invoice_id?: string | null;
          created_by?: string | null;
          created_at?: string;
        };
        Relationships: [];
      };
      platform_settings: {
        Row: {
          key: string;
          value: Json;
          updated_at: string;
          updated_by: string | null;
        };
        Insert: {
          key: string;
          value: Json;
          updated_at?: string;
          updated_by?: string | null;
        };
        Update: {
          key?: string;
          value?: Json;
          updated_at?: string;
          updated_by?: string | null;
        };
        Relationships: [];
      };
      admin_activity_log: {
        Row: {
          id: string;
          admin_user_id: string | null;
          action: string;
          entity: string;
          entity_id: string | null;
          before: Json | null;
          after: Json | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          admin_user_id?: string | null;
          action: string;
          entity: string;
          entity_id?: string | null;
          before?: Json | null;
          after?: Json | null;
          created_at?: string;
        };
        Update: {
          id?: string;
          admin_user_id?: string | null;
          action?: string;
          entity?: string;
          entity_id?: string | null;
          before?: Json | null;
          after?: Json | null;
          created_at?: string;
        };
        Relationships: [];
      };
      user_roles: {
        Row: {
          user_id: string;
          role: Database["public"]["Enums"]["app_role"];
          created_at: string;
        };
        Insert: {
          user_id: string;
          role: Database["public"]["Enums"]["app_role"];
          created_at?: string;
        };
        Update: {
          user_id?: string;
          role?: Database["public"]["Enums"]["app_role"];
          created_at?: string;
        };
        Relationships: [];
      };
    };
    Views: {
      [_ in never]: never;
    };
    Functions: {
      get_my_role: {
        Args: never;
        Returns: Database["public"]["Enums"]["app_role"];
      };
      get_user_portal: {
        Args: { _user_id: string };
        Returns: Database["public"]["Enums"]["app_role"];
      };
      get_user_role: {
        Args: { _user_id: string };
        Returns: Database["public"]["Enums"]["app_role"];
      };
      has_password: {
        Args: never;
        Returns: boolean;
      };
    };
    Enums: {
      app_role: "admin" | "provider" | "patient";
      eligibility_result: "eligible" | "ineligible" | "needs_review";
      intake_session_status:
        "in_progress" | "payment_pending" | "completed" | "abandoned" | "expired";
      medication_relationship: "contraindicated" | "caution" | "alternative";
      medicine_status: "draft" | "active" | "published" | "archived";
      q_question_type:
        | "single_select"
        | "single_choice"
        | "multi_select"
        | "multi_choice"
        | "text"
        | "number"
        | "boolean"
        | "yes_no";
      sex_type: "male" | "female" | "other";
    };
    CompositeTypes: {
      [_ in never]: never;
    };
  };
};

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">;
type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">];

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R;
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] & DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R;
      }
      ? R
      : never
    : never;

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    keyof DefaultSchema["Tables"] | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I;
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I;
      }
      ? I
      : never
    : never;

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    keyof DefaultSchema["Enums"] | { schema: keyof DatabaseWithoutInternals },
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never) = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never;

export const Constants = {
  public: {
    Enums: {
      app_role: ["admin", "provider", "patient"],
      eligibility_result: ["eligible", "ineligible", "needs_review"],
      intake_session_status: [
        "in_progress",
        "payment_pending",
        "completed",
        "abandoned",
        "expired",
      ],
      medication_relationship: ["contraindicated", "caution", "alternative"],
      medicine_status: ["draft", "active", "published", "archived"],
      q_question_type: [
        "single_select",
        "single_choice",
        "multi_select",
        "multi_choice",
        "text",
        "number",
        "boolean",
        "yes_no",
      ],
      sex_type: ["male", "female", "other"],
    },
  },
} as const;
