import { createFileRoute } from "@tanstack/react-router";

import { Museum } from "@/components/museum/Museum";

const title = "THABET ALSOHIPY — استوديو التقنية الإبداعية";
const description =
  "THABET ALSOHIPY — Creative Technology Studio. Design · Develop · Innovate. استوديو تقني مستقبلي فاخر ثلاثي الأبعاد بواجهة زجاجية راقية.";

// The home route ships no og:image, so serve-time hosting can inject the
// project's social preview (explicit og:image or latest screenshot).
export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title },
      { name: "description", content: description },
      { property: "og:title", content: title },
      { property: "og:description", content: description },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Index,
});

function Index() {
  return <Museum />;
}
