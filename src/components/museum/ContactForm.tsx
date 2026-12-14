import { useMutation } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useState, type FormEvent } from "react";

import { submitContact } from "@/lib/contact.functions";
import { getStudioStrings, type StudioLang } from "@/lib/museum/i18n";

export function ContactForm({ lang = "ar" }: { lang?: StudioLang }) {
  const t = getStudioStrings(lang).form;
  const send = useServerFn(submitContact);
  const [sent, setSent] = useState(false);
  const mutation = useMutation({
    mutationFn: (input: { name: string; email: string; project: string; website: string }) =>
      send({ data: input }),
    onSuccess: (result) => setSent(result.ok),
  });
  const failed = mutation.isError || (mutation.isSuccess && !mutation.data.ok);

  const onSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (mutation.isPending || sent) return;
    const form = new FormData(event.currentTarget);
    const text = (key: string) => String(form.get(key) ?? "");
    mutation.mutate({
      name: text("name"),
      email: text("email"),
      project: text("project"),
      website: text("website"),
    });
  };

  return (
    <form className="mu-form" onSubmit={onSubmit}>
      <label>
        <span>{t.nameLabel}</span>
        <input type="text" name="name" required maxLength={200} placeholder={t.namePlaceholder} />
      </label>
      <label>
        <span>{t.emailLabel}</span>
        <input
          type="email"
          name="email"
          required
          maxLength={320}
          placeholder={t.emailPlaceholder}
        />
      </label>
      <label>
        <span>{t.projectLabel}</span>
        <textarea name="project" required maxLength={5000} placeholder={t.projectPlaceholder} />
      </label>
      <input
        type="text"
        name="website"
        tabIndex={-1}
        autoComplete="off"
        aria-hidden="true"
        className="mu-trap"
      />
      <button type="submit" className="mu-btn mu-ui" disabled={mutation.isPending || sent}>
        {sent ? t.sent : mutation.isPending ? t.sending : failed ? t.tryAgain : t.send}
      </button>
      <p className="mu-form-note" role="status">
        {failed ? t.errorNote : ""}
      </p>
    </form>
  );
}
