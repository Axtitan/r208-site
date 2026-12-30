/* Client-safe admin UI configs. Mirrors src/lib/collections.ts (server). */

export type FieldConfig = {
  key: string;
  label: string;
  type: "text" | "textarea" | "checkbox" | "select" | "datetime";
  required?: boolean;
  placeholder?: string;
  help?: string;
  rows?: number;
  options?: { value: string; label: string }[];
};

export type CollectionConfig = {
  key: string;
  title: string;
  singular: string;
  apiPath: string;
  adminPath: string;
  titleField: string;
  metaFields: string[];
  reorderable: boolean;
  createLabel: string;
  description: string;
  viewPath?: (row: Record<string, any>) => string;
  fields: FieldConfig[];
};

const CAT_OPTIONS = [
  { value: "web", label: "Web" },
  { value: "uiux", label: "UI/UX" },
  { value: "graphics", label: "Graphics" },
  { value: "security", label: "Security" },
  { value: "3d", label: "3D" },
  { value: "video", label: "Video" },
  { value: "ai", label: "AI" },
  { value: "copy", label: "Copy" },
];

export const COLLECTIONS: Record<string, CollectionConfig> = {
  services: {
    key: "services",
    title: "Services",
    singular: "service",
    apiPath: "/api/admin/services",
    adminPath: "/admin/services",
    titleField: "name",
    metaFields: ["num", "cat"],
    reorderable: true,
    createLabel: "+ New service",
    description:
      "The eight main services are always on the site, because each one is a part of the key on the home page. You can change their name and introduction here. A service you add yourself gets its own simple page.",
    viewPath: (r) => `/service-${r.slug}.html`,
    fields: [
      { key: "name", label: "Name", type: "text", required: true },
      { key: "slug", label: "URL slug", type: "text", help: "The end of the page address: /service-<slug>.html. Leave it as it is for the eight main services." },
      { key: "num", label: "Number", type: "text", placeholder: "01" },
      { key: "cat", label: "Category", type: "select", options: CAT_OPTIONS },
      { key: "tags", label: "Tags", type: "text", placeholder: "Websites / Online shops / Web apps", help: "Shown only on services you add yourself." },
      { key: "lede", label: "Introduction", type: "textarea", rows: 3, help: "The first sentence or two on the service's page. Also used in lists, shortened." },
      { key: "published", label: "Published (visible on the site)", type: "checkbox" },
    ],
  },
  testimonials: {
    key: "testimonials",
    title: "Testimonials",
    singular: "testimonial",
    apiPath: "/api/admin/testimonials",
    adminPath: "/admin/testimonials",
    titleField: "name",
    metaFields: ["role"],
    reorderable: true,
    createLabel: "+ New testimonial",
    description: "What clients say about you, shown on the projects page. The three example quotes the site came with are never shown, so you can delete them.",
    fields: [
      { key: "quote", label: "Quote", type: "textarea", rows: 4, required: true },
      { key: "name", label: "Person", type: "text", required: true, placeholder: "Their name" },
      { key: "role", label: "Role / Company", type: "text", placeholder: "CEO, Company name" },
      { key: "published", label: "Published (visible on the site)", type: "checkbox" },
    ],
  },
  posts: {
    key: "posts",
    title: "Journal",
    singular: "post",
    apiPath: "/api/admin/posts",
    adminPath: "/admin/posts",
    titleField: "title",
    metaFields: ["slug", "tags"],
    reorderable: false,
    createLabel: "+ New post",
    description:
      "Articles at /journal. They help people find you on Google and in AI answers, so answer one real question per post. You can use Markdown: ## for headings, **bold**, *italic*, - for lists and [text](https://…) for links.",
    viewPath: (r) => `/journal/${r.slug}`,
    fields: [
      { key: "title", label: "Title", type: "text", required: true },
      { key: "slug", label: "URL slug", type: "text", help: "/journal/<slug>" },
      { key: "excerpt", label: "Excerpt", type: "textarea", rows: 2, help: "Shown in the list of posts and in search results." },
      { key: "body", label: "Body (Markdown)", type: "textarea", rows: 16 },
      { key: "coverUrl", label: "Cover image URL", type: "text", placeholder: "https://… (optional)" },
      { key: "tags", label: "Tags", type: "text", placeholder: "web security seo" },
      { key: "publishedAt", label: "Publish date", type: "datetime", help: "Defaults to the moment you first publish" },
      { key: "published", label: "Published (live at /journal)", type: "checkbox" },
      { key: "seoTitle", label: "SEO title (optional)", type: "text", help: "The title shown in Google. Leave it empty to use the post's own title." },
      { key: "seoDescription", label: "SEO description (optional)", type: "textarea", rows: 2 },
    ],
  },
};
