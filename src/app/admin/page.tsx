import Link from "next/link";

export const dynamic = "force-dynamic";

const SECTIONS = [
  {
    href: "/admin/projects",
    title: "Projects",
    desc: "The projects on the home page, the projects page and their own pages, with pictures, films and downloads.",
  },
  {
    href: "/admin/services",
    title: "Services",
    desc: "The name and introduction of each service, and any new services you add.",
  },
  {
    href: "/admin/testimonials",
    title: "Testimonials",
    desc: "What clients say about you, shown on the projects page.",
  },
  {
    href: "/admin/posts",
    title: "Journal",
    desc: "Articles in the journal. They help people find you on Google and in AI answers.",
  },
  {
    href: "/admin/enquiries",
    title: "Enquiries",
    desc: "Messages sent through the contact forms on the website.",
  },
  {
    href: "/admin/security",
    title: "Security and backup",
    desc: "Turn on two-step sign-in, and download a copy of everything.",
  },
];

export default function AdminHome() {
  return (
    <div>
      <h1 className="mb-2 disp text-3xl font-extrabold">What do you want to edit?</h1>
      <p className="mb-10 max-w-xl text-sm text-mute">
        What you save here is on the website about a minute later. If you still see the old version, refresh the page once more. Drafts stay hidden until you publish them.
      </p>
      <div className="grid gap-4 sm:grid-cols-2">
        {SECTIONS.map((s) => (
          <Link
            key={s.href}
            href={s.href}
            className="tilecap p-6"
          >
            <h2 className="mb-2 disp text-lg font-bold">
              {s.title}
            </h2>
            <p className="text-sm text-mute">{s.desc}</p>
          </Link>
        ))}
      </div>
    </div>
  );
}
