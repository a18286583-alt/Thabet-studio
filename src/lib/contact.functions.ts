// Studio Thabet Alsohipy — Contact Submission Server Function
import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

const schema = z.object({
  name: z.string().trim().min(1).max(200),
  email: z.string().trim().email().max(320),
  project: z.string().trim().min(1).max(5000),
  // Honeypot field left empty by human visitors
  website: z.string().max(200).optional(),
});

export const submitContact = createServerFn({ method: "POST" })
  .inputValidator((d) => schema.parse(d))
  .handler(async ({ data }) => {
    const { name, email, project, website } = data;
    const id = crypto.randomUUID();
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { error } = await supabaseAdmin
      .from("contact_submissions")
      .insert({ id, name, email, project });
    if (error) {
      console.error("[Studio Thabet Alsohipy] contact form error:", error.message);
      return { ok: false };
    }
    if (website) return { ok: true };
    return { ok: true };
  });
