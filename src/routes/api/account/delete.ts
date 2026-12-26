import { createFileRoute } from "@tanstack/react-router";
import { createClient } from "@supabase/supabase-js";
import type { Database } from "@/integrations/supabase/types";

export const Route = createFileRoute("/api/account/delete")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const authHeader = request.headers.get("authorization");
        if (!authHeader || !authHeader.startsWith("Bearer ")) {
          return new Response(JSON.stringify({ error: "Authorization token required." }), {
            status: 401,
            headers: { "content-type": "application/json" },
          });
        }

        const token = authHeader.slice("Bearer ".length).trim();
        const SUPABASE_URL = process.env["SUPABASE_URL"];
        const SUPABASE_PUBLISHABLE_KEY = process.env["SUPABASE_PUBLISHABLE_KEY"];

        if (!SUPABASE_URL || !SUPABASE_PUBLISHABLE_KEY) {
          return new Response(JSON.stringify({ error: "Account service is not configured." }), {
            status: 500,
            headers: { "content-type": "application/json" },
          });
        }

        const userClient = createClient<Database>(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY, {
          global: {
            headers: {
              apikey: SUPABASE_PUBLISHABLE_KEY,
              Authorization: `Bearer ${token}`,
            },
          },
          auth: {
            storage: undefined,
            persistSession: false,
            autoRefreshToken: false,
          },
        });

        const { data: userData, error: userError } = await userClient.auth.getUser(token);
        if (userError || !userData.user) {
          return new Response(JSON.stringify({ error: "Invalid or expired session." }), {
            status: 401,
            headers: { "content-type": "application/json" },
          });
        }

        const userId = userData.user.id;

        // Owner-scoped delete of profiles cascades threads, messages, mood_logs, memory_facts, and guardian_consents.
        const { error: profileError } = await userClient
          .from("profiles")
          .delete()
          .eq("user_id", userId);
        if (profileError) {
          return new Response(JSON.stringify({ error: "Could not remove account records." }), {
            status: 500,
            headers: { "content-type": "application/json" },
          });
        }

        let authUserRemoved = false;
        if (process.env["SUPABASE_SERVICE_ROLE_KEY"]) {
          try {
            const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
            const { error: deleteAuthError } = await supabaseAdmin.auth.admin.deleteUser(userId);
            authUserRemoved = !deleteAuthError;
          } catch {
            authUserRemoved = false;
          }
        }

        return new Response(
          JSON.stringify({
            deletedRecords: true,
            authUserRemoved,
          }),
          {
            status: 200,
            headers: { "content-type": "application/json" },
          },
        );
      },
    },
  },
});
