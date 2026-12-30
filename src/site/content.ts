/* The words of the site. Projects, journal posts and testimonials come from the database (the admin panel);
   everything else that visitors read is here. Keep it true: no numbers, clients or claims we can't show. */

export const SITE = "https://www.r208tech.com";
export const MAIL = "r208technologies@gmail.com";

export const HOME = {
  title: "R208 | Web Design, App & Branding Agency in Abuja, Nigeria",
  desc: "R208 is a digital agency in Abuja, Nigeria. Ten people design and build websites, apps, brands, 3D, video and AI automation for clients anywhere.",
  h1: "Websites, apps and brands, built by one team.",
  intro: "R208 is a digital agency in Abuja, Nigeria. We work with clients anywhere.",
  tip: "Press the 8, or drag it up to see what we do.",
  tipTouch: "Press the 8, or scroll to see what we do.",
  tipOpen: "Pick a service, or press its letter on your keyboard.",
  tipOpenTouch: "Tap a service to read about it.",
};

export type Faq = [question: string, answer: string];

export type ServiceCopy = {
  slug: string;
  /* the letter on its key: visitors can press it on their own keyboard */
  letter: string;
  name: string;
  cat: string;
  /* one line, used in lists */
  short: string;
  title: string;
  desc: string;
  lede: string;
  about: string;
  items: [title: string, text: string][];
  faq: Faq[];
};

/* In the order of the parts of the 3D key, top to bottom. */
export const SERVICES: ServiceCopy[] = [
  {
    slug: "copywriting",
    letter: "C",
    name: "Copywriting",
    cat: "copy",
    short: "Website copy, product text and brand messaging in plain language.",
    title: "Website Copywriting & Brand Messaging | R208",
    desc: "Website copywriting from R208 in Abuja, Nigeria: brand messaging, page copy, product text and launch emails, written in plain language.",
    lede: "We write website copy, product text and brand messaging that people understand the first time they read it.",
    about: "We start by working out what you offer, who it is for and why someone should pick you. Then we write the pages, the buttons, the emails and the launch posts so they all sound like the same company.",
    items: [
      ["Messaging", "What you say first, the proof behind it and answers to the usual doubts."],
      ["Voice guide", "Short rules with examples, so your team can keep writing in the same voice."],
      ["Page copy", "Every page of the site, laid out section by section and ready to build."],
      ["Product and campaign text", "Buttons, error messages, emails and launch posts."],
    ],
    faq: [
      ["Can you write copy for a site you are not designing?", "Yes. You get the copy in a document laid out page by page, ready for whoever is building the site."],
      ["How do you make it sound like us?", "We write a short voice guide first, with examples of what to say and what to avoid. You approve it before we write the pages."],
      ["What does copywriting cover?", "Brand messaging, website pages, product text, emails and launch material. You can order all of it or a single page."],
    ],
  },
  {
    slug: "graphics-design",
    letter: "G",
    name: "Graphic Design",
    cat: "graphics",
    short: "Logos, brand identities, print and social media design.",
    title: "Graphic Design & Branding in Abuja, Nigeria | R208",
    desc: "Logo design, brand identity, print and social media design from R208, a design team in Abuja, Nigeria working with clients anywhere.",
    lede: "We design logos and brand identities that stay consistent on a website, an invoice, a T-shirt and a phone screen.",
    about: "You get a logo, colours, type and layout rules, along with the templates your team uses every week. We test the design in the awkward places too, such as a tiny browser icon or a one-colour print.",
    items: [
      ["Brand identity", "Main and secondary logos, with rules for size and spacing."],
      ["Type and colour", "Fonts, sizes and colours that are easy to read together."],
      ["Print and social", "Decks, stationery, social media templates and print-ready artwork."],
      ["Brand guide", "One document your team and printers can follow without asking us."],
    ],
    faq: [
      ["What do I get with a brand identity?", "A main logo, secondary versions, fonts, colours, templates for the things you make most often and a brand guide that explains how to use them."],
      ["Can you refresh a logo we already have?", "Yes. If people already recognise it, we keep what they know and fix the parts that do not work, such as how it looks at small sizes."],
      ["Do you design for print as well as screens?", "Yes. We prepare print-ready artwork for stationery and merchandise, along with the versions for web and social media."],
    ],
  },
  {
    slug: "cybersecurity",
    letter: "S",
    name: "Cybersecurity",
    cat: "security",
    short: "Penetration testing for websites, APIs and Android apps.",
    title: "Penetration Testing & Cybersecurity in Nigeria | R208",
    desc: "Penetration testing for websites, APIs and Android apps by R208 in Abuja, Nigeria. Clear reports, ranked by risk, with the fix for each issue.",
    lede: "We test your website, API or Android app the way an attacker would, then show you how to fix what we find.",
    about: "Most of our testing is done by hand, with extra attention on logins, permissions and private data. You get a list ranked by risk that your developers can work through, with steps to repeat each problem and a fix for it.",
    items: [
      ["Threat model", "What you need to protect, who might want it and how they could get in."],
      ["Penetration test", "Manual testing of login, access control, injection and business logic."],
      ["Report", "Every issue ranked by severity, with proof and the steps to fix it."],
      ["Fixes and retest", "Help for your developers, then a second test to confirm the fixes work."],
    ],
    faq: [
      ["What is a penetration test?", "A penetration test is an attack on your own system that you have agreed to. A tester tries to break in the way a criminal would, then tells you what worked and how to fix it."],
      ["What can you test?", "Websites, web APIs and Android apps. We look hardest at login, permissions and private data that should not be exposed."],
      ["What is in the report?", "Each issue, how serious it is, how to repeat it and how to fix it. Once your developers have made the fixes, we test again."],
    ],
  },
  {
    slug: "ui-ux-design",
    letter: "U",
    name: "UI/UX Design",
    cat: "uiux",
    short: "App and website screens, tested before anyone writes code.",
    title: "UI/UX Design for Apps & Websites in Nigeria | R208",
    desc: "UI/UX design from R208 in Abuja, Nigeria: user flows, app and website screens in Figma, and clickable prototypes you can test before building.",
    lede: "We design apps and websites that people can use without being shown how.",
    about: "We look at what your users are trying to get done, map the steps, then design the screens. The risky parts become a clickable prototype early, so problems show up before anyone writes code.",
    items: [
      ["Research and review", "Interviews, a look at how people use what you have now and a list of what gets in their way."],
      ["User flows", "Every step of each task, including errors and empty screens."],
      ["Screen design", "Finished screens for phone and desktop, in light and dark."],
      ["Clickable prototype", "A working model you can test with real people and show to your team."],
    ],
    faq: [
      ["What is the difference between UI and UX design?", "UX design decides the steps: what people see first, what comes next and what happens when something goes wrong. UI design decides how each screen looks. We do both together."],
      ["Which tools do you use?", "We design and prototype in Figma, so you can open the files, comment on them and click through the prototype in your browser."],
      ["Can you redesign an app that already exists?", "Yes. We review it first and list what gets in people's way. Then we fix those problems along with how it looks."],
    ],
  },
  {
    slug: "video-editing",
    letter: "V",
    name: "Video Editing",
    cat: "video",
    short: "Editing, motion graphics, captions and sound for ads and social media.",
    title: "Video Editing & Motion Graphics | R208",
    desc: "Video editing by R208 in Abuja, Nigeria: brand films, ads and social media videos with motion graphics, sound, colour and captions.",
    lede: "We edit brand films, ads and social media videos, and send them ready to post.",
    about: "We find the story in your footage, cut it, then add sound, colour, titles and captions. You get one main version and every size and length your channels need.",
    items: [
      ["Edit", "Story outline, first cut and final cut, with two rounds of changes."],
      ["Motion graphics", "Titles, name tags and animated logos."],
      ["Sound and colour", "A clean mix, licensed music and a consistent look."],
      ["Ready-to-post files", "Wide, vertical and square versions, with captions and thumbnails."],
    ],
    faq: [
      ["What do I need to send you?", "Your raw footage, your logo files and a short note on where the video will be shown and who it is for."],
      ["Which video sizes do you deliver?", "Wide (16:9), vertical (9:16) and square (1:1), with captions and thumbnails."],
      ["How many rounds of changes are included?", "Two. The first is on the rough cut, while big changes are still easy to make. The second is on the final cut."],
    ],
  },
  {
    slug: "ai-automation",
    letter: "A",
    name: "AI Automation",
    cat: "ai",
    short: "AI agents and automations that take repetitive work off your team.",
    title: "AI Automation & AI Agents in Nigeria | R208",
    desc: "AI automation from R208 in Abuja, Nigeria. We build AI agents, bots and integrations that take repetitive work off your team, with people in control.",
    lede: "We build AI agents, bots and integrations that take repetitive work off your team.",
    about: "We watch how the work gets done today, pick the steps that cost the most time and automate those first. Every run is logged, unclear cases go to a person, and you can switch it off or undo it.",
    items: [
      ["Process map", "How the work runs now, how long each step takes and what is worth automating."],
      ["Build", "The automation, connected to the tools you already use."],
      ["Testing", "Accuracy checks on real examples, and alerts when something goes wrong."],
      ["Training", "A guide, a session with your team and a named person who looks after it."],
    ],
    faq: [
      ["What kind of work can be automated?", "Work that repeats and follows rules: sorting messages, filling in forms, writing first drafts, or moving information from one tool to another."],
      ["Does a person still check the results?", "Yes, wherever a mistake would matter. When the system is unsure, it passes the case to someone on your team, and every run is logged."],
      ["What AI products has R208 built?", "Stealth Assist, a browser extension that lets you ask an AI model a question on any web page, and FeedBridge, a Telegram bot that delivers new posts from websites to group chats."],
    ],
  },
  {
    slug: "3d-design",
    letter: "3",
    name: "3D Design",
    cat: "3d",
    short: "Product renders, 3D models and interactive 3D for the web.",
    title: "3D Design, Product Renders & WebGL | R208",
    desc: "3D design from R208 in Abuja, Nigeria: product renders, 3D models, turntables and interactive WebGL scenes that run in a web browser.",
    lede: "We make product renders, 3D models and interactive 3D that runs in a web browser.",
    about: "We model your product to its real size, then set the materials, lighting and camera to match your brand. Use the result as pictures or video, or put it on your website for people to turn and explore.",
    items: [
      ["3D models", "Clean models built to real-world size."],
      ["Materials and lighting", "Surfaces, light and camera angles that match your brand."],
      ["Renders", "Stills and turntable videos in the sizes your channels need."],
      ["3D for the web", "A compressed model and an interactive scene, tuned to load quickly."],
    ],
    faq: [
      ["Can 3D run in a web browser?", "Yes. The keyboard key on our home page and the Room, our office in 3D, both run live in your browser with nothing to install."],
      ["Can you render a product that does not exist yet?", "Yes. We can model it from drawings, sketches or CAD files, so you have pictures before the first sample is made."],
      ["Which files do I get?", "Stills and turntable videos in the sizes you need, or a compressed glTF model if it is going on a website."],
    ],
  },
  {
    slug: "web-design-development",
    letter: "W",
    name: "Web Design & Development",
    cat: "web",
    short: "Websites, online shops and web apps, designed and coded by one team.",
    title: "Web Design & Development in Abuja, Nigeria | R208",
    desc: "Web design and development by R208 in Abuja, Nigeria. Fast websites, online shops and web apps you can update yourself, at a fixed price.",
    lede: "We design and build websites, online shops and web apps that load fast and are easy to update.",
    about: "One team plans the pages, designs them, writes the code and puts the site live. It is made for phones first, and it comes with an editor so your own people can change text, prices and pictures without calling a developer.",
    items: [
      ["Plan", "A sitemap, page outlines and a content list, agreed before design starts."],
      ["Design", "Every page designed in Figma, for phone and desktop."],
      ["Build", "Clean code that works on any screen, with a content editor connected."],
      ["Handover", "Video walkthroughs, written notes and 30 days of fixes after launch."],
    ],
    faq: [
      ["How much does a website cost?", "A focused marketing site usually costs $3,000 to $8,000. A site with a content editor and a blog costs $5,000 to $12,000, and an online shop or web product starts at about $10,000. You get a fixed price in writing before work starts."],
      ["Can I update the website myself?", "Yes. We connect a content editor and show your team how to use it, so you can change text, pictures and products on your own."],
      ["What do you build websites with?", "HTML, CSS, JavaScript and Next.js for custom sites, and WordPress with WooCommerce when that suits the project better."],
    ],
  },
];

export const STEPS: [title: string, text: string][] = [
  ["Plan", "We talk through what you need, then send a written scope with a fixed price."],
  ["Build", "You get a live link and an update every Friday until it is done."],
  ["Test", "We check speed, security and accessibility on real phones and computers."],
  ["Launch", "We put it live, show your team how to run it and fix anything that comes up for 30 days."],
];

export const SERVICES_FAQ: Faq[] = [
  ["What services does R208 offer?", "Eight: web design and development, UI/UX design, graphic design, cybersecurity, 3D design, video editing, AI automation and copywriting. You can hire us for one of them or for a whole project."],
  ["How much does a project cost?", "It depends on the size of the work. A focused marketing website usually costs $3,000 to $8,000. For anything else, tell us what you need and we will send a written scope with a fixed price."],
  ["What happens after I get in touch?", "We reply within one business day, talk through the project with you, then send a written scope and a fixed price. Work starts once you approve it."],
];

export const ABOUT_FAQ: Faq[] = [
  ["What is R208?", "R208 (R208 Technologies) is a digital agency of ten people in Abuja, Nigeria. It designs and builds websites, apps, brands, 3D, video and AI automation, and tests software for security problems."],
  ["Why is it called R208?", "R208 is short for Room 208, the room where the first project was built."],
  ["Where is R208 based?", "In Abuja, Nigeria. The team works remotely with clients anywhere, including Kozak Aluminum & Roofing in Toronto, Canada."],
  ["Who founded R208?", "Terence Bentem, a computer engineer by training who works as a web designer and developer."],
];

export const RULES: [title: string, text: string][] = [
  ["One team from start to finish", "The people who plan your project also design it, build it and test it. You always know who to ask."],
  ["Progress every week", "You get a live link and see new work on it every Friday, so there are no surprises at the end."],
  ["Yours to run", "We document what we build and train your team to use it, so you are not tied to us."],
];

/* the first choice is what the form starts on */
export const BUDGETS = ["Not sure yet", "Under $5k", "$5k to $15k", "$15k to $50k", "$50k+"];

export type Person = {
  img: string;
  name: string;
  links: [label: string, url: string][];
  aka: string;
  role: string;
  bio: string;
  off: string;
  into: string;
};

/* The first sentence each service row in the database was created with. A row that still has it was never edited in the
   admin panel, so the page shows the newer words above; once someone edits it there, their words are used. */
export const UNEDITED = [
  "Sites that load fast, read clearly and convert. Designed and built in the same room, so nothing gets lost in handoff.",
  "Interfaces people move through without thinking. We design the flow first, then the surface.",
  "Identity systems with enough range to survive contact with the real world.",
  "Find it before someone else does. Practical security for teams that ship weekly.",
  "Product renders and real-time 3D that make a thing feel physical before it exists.",
  "Cuts with rhythm. Edits built around the first three seconds and the last call to action.",
  "Take the repetitive work off your team. Automations that fail loudly, not silently.",
  "Words that carry weight. Positioning first, then every line on the page.",
];

/* Example quotes the database was created with. They are not from real clients, so they are never shown. */
export const EXAMPLE_QUOTES = ["Novalend", "Atelier Noir", "Flowstate"];

/* Same for a name that was corrected ("Graphics Design" is now "Graphic Design"). */
export const OLD_NAMES = ["Graphics Design"];
