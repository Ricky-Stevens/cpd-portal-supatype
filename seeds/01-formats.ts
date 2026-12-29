import type { SeedContext } from "@supatype/cli/seed";

const formats = {
  "BCS Webinar": "#2563eb",
  Webinar: "#7c3aed",
  "Online Resource": "#059669",
  "Online Course": "#0891b2",
  Practical: "#d97706",
  Conference: "#dc2626",
  Book: "#4f46e5",
  "Audio Book": "#9333ea",
  "E-book": "#6366f1",
  "Existing Role": "#64748b",
  "University Paper": "#0d9488",
};

export default function seed({ db }: SeedContext) {
  Object.entries(formats).forEach(([name, color], sort_order) => {
    db.activity_format.upsert({ where: { name }, data: { name, color, sort_order } });
  });
}
