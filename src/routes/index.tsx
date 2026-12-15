import { createFileRoute } from "@tanstack/react-router";
import riceToolHtml from "../../docs/index.html?raw";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "RICE Prioritization Tool | Feature Prioritization" },
      {
        name: "description",
        content: "Calculate RICE scores, compare product features, and rank a backlog by priority.",
      },
      { property: "og:title", content: "RICE Prioritization Tool | Feature Prioritization" },
      {
        property: "og:description",
        content: "Calculate RICE scores, compare product features, and rank a backlog by priority.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Index,
});

function Index() {
  return (
    <iframe
      className="fixed inset-0 block h-dvh w-full border-0 bg-background"
      title="RICE Prioritization Tool"
      srcDoc={riceToolHtml}
      loading="eager"
      allow="clipboard-read; clipboard-write"
    />
  );
}
