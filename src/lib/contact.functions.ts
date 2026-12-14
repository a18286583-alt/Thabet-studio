import { createServerFn } from "@tanstack/react-start";
import { notifyOwner } from "@lovable.dev/email-js";
import { z } from "zod";

const schema = z.object({
  name: z.string().trim().min(1).max(200),
  email: z.string().trim().email().max(320),
  project: z.string().trim().min(1).max(5000),
  // hidden field a person leaves empty
  website: z.string().max(200).optional(),
});

// Stores one contact form message, then emails the project's owner about it.
export const submitContact = createServerFn({ method: "POST" })
  .inputValidator((d) => schema.parse(d))
  .handler(async ({ data }) => {
    const { name, email, project, website } = data;
    const id = crypto.randomUUID();
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { error } = await supabaseAdmin.from("contact_submissions").insert({ id, name, email, project });
    if (error) {
      console.error("contact form: could not store the message", error.message);
      return { ok: false };
    }
    if (website) return { ok: true }; // a bot: stored, not emailed
    const apiKey = process.env["LOVABLE_API_KEY"];
    if (!apiKey) {
      console.warn(
        "[AI Studio] LOVABLE_API_KEY not configured — contact submission stored in memory, email skipped",
      );
      return { ok: true };
    }
    try {
      await notifyOwner(
        {
          subject: "New contact form message",
          text: `Name: ${name}\nEmail: ${email}\n\n${project}`,
          replyTo: email,
        },
        { apiKey, idempotencyKey: `contact-${id}` },
      );
    } catch (err) {
      console.warn("[AI Studio] notifyOwner failed — continuing after storing message", err);
    }
    return { ok: true };
  });
