import type { Project, ProjectGroup } from "@/types";

/** In display order. */
export const projectGroups: ProjectGroup[] = [
  { id: "daily", title: "In use every day" },
  { id: "ai", title: "AI that shows its work" },
  { id: "everyone", title: "Made for everyone" },
  { id: "friends", title: "Made for friends" },
];

// In display order, group by group.
export const projects: Project[] = [
  {
    id: "trackery",
    title: "Trackery",
    label: ["Live in production", "Full-stack desktop app"],
    status: "live",
    group: "daily",
    type: "desktop",
    tagline:
      "The app a lab instrument distributor uses every day to run its orders and stock.",
    metric: { value: "2", label: "warehouses, run from one app" },
    highlights: [
      "Quotes, orders, deliveries, invoices and returns, all in one place.",
      "A dashboard shows revenue, unpaid invoices, stock value and low-stock alerts.",
      "Staff edits to an order wait for admin approval, and the invoice and receipt only unlock once every item is delivered.",
    ],
    note: "I'm the lead developer, working with a co-developer. It's an internal tool, so there's no public demo.",
    underTheHood: [
      "React and Electron on the desktop, talking to a remote PostgreSQL database so stock stays in sync in real time.",
      "A zero-trust network over Tailscale, so staff can reach the system from anywhere without the database ever being exposed to the public internet.",
      "The PostgreSQL schema is designed around how the business actually works day to day.",
    ],
    tech: ["React", "Node.js", "Electron", "PostgreSQL", "Zustand", "Tailscale"],
    image: "/projects/trackery.webp",
    imageSize: { width: 960, height: 504 },
  },
  {
    id: "let-it-cook",
    title: "Let It Cook",
    label: ["Personal", "AI agent"],
    group: "ai",
    type: "ai",
    tagline:
      "An AI research agent that plans, picks its own tools and checks its work.",
    metric: {
      value: "4",
      label: "agentic patterns: planning, tool use, memory and reflection",
    },
    highlights: [
      "I built the agent loop myself in LangGraph, as a custom stateful graph.",
      "It can search the web, look through documents or use a calculator that never runs the AI's code.",
      "You can watch every step live, with rate limits and LangSmith tracing behind it.",
    ],
    underTheHood: [
      "Function calling picks between web search, document retrieval over local embeddings and a calculator parsed from an AST, so it cannot run arbitrary code.",
      "A self-correction loop grades each draft and revises it when it falls short, with hard caps so it always finishes.",
    ],
    tech: ["LangGraph", "LangChain", "Gemini", "ChromaDB", "FastAPI", "Next.js", "TypeScript", "Docker"],
    links: {
      live: "https://letitcook-rl.vercel.app/",
      github: "https://github.com/riskilinardi/let-it-cook",
    },
    image: "/projects/letitcook.webp",
    imageSize: { width: 1309, height: 969 },
  },
  {
    id: "pull-the-receipts",
    title: "Pull The Receipts",
    label: ["Personal", "AI / RAG"],
    group: "ai",
    type: "ai",
    tagline: "Document Q&A that shows its receipts, or tells you it doesn't know.",
    metric: {
      value: "0",
      label: "lines of LangChain. I wrote every RAG step by hand to understand it.",
    },
    highlights: [
      "Every answer points to the exact file and page it came from.",
      "Each part can be swapped out, and the tests run without internet.",
    ],
    underTheHood: [
      "Every stage is explicit: document loading, sentence-aware chunking, local embeddings, vector retrieval, prompt augmentation and generation.",
      "Answers stream token by token over Server-Sent Events, with the sources sent first.",
    ],
    tech: ["Python", "FastAPI", "ChromaDB", "Next.js", "TypeScript", "Pydantic", "pytest", "Docker"],
    links: {
      live: "https://pullthereceipts-rl.vercel.app/",
      github: "https://github.com/riskilinardi/pull-the-receipts",
    },
    image: "/projects/pullthereceipts.webp",
    imageSize: { width: 1492, height: 991 },
  },
  {
    id: "fakenews-bert",
    title: "Fake News Classifier",
    label: ["Personal", "ML"],
    group: "ai",
    type: "ai",
    tagline: "A fake news detector that shows you which words made it decide.",
    metric: { value: "69% → 71%", label: "accuracy, once it knew who said it and where" },
    story: "The surprise: a bigger model wasn't the fix. More context was.",
    highlights: [
      "I compared five models, from Naive Bayes to a fine-tuned BERT.",
      "It runs on FastAPI in Docker, with 15 passing tests.",
    ],
    underTheHood: [
      "Fine-tuned bert-base-uncased on the PolitiFact dataset.",
      "Token-level explanations use integrated gradients, a more reliable signal than raw attention.",
      "Runs as separate services: a FastAPI backend on Hugging Face Spaces, a Next.js frontend on Vercel and the model on the Hugging Face Hub.",
    ],
    tech: ["PyTorch", "BERT", "Hugging Face", "FastAPI", "Next.js", "TypeScript", "Docker"],
    links: {
      live: "https://fakenewsbert-rl.vercel.app/",
      github: "https://github.com/riskilinardi/fake-news-bert",
    },
    image: "/projects/fakenews.webp",
    imageSize: { width: 711, height: 491 },
    lightImage: true,
  },
  {
    id: "togethersafe",
    title: "TogetherSafe",
    label: ["Final year project", "Mobile app"],
    group: "everyone",
    type: "mobile",
    tagline:
      "An emergency preparedness app with a calm mode for everyday use and an emergency mode for a crisis.",
    metric: { value: "57% → 86%", label: "preparedness knowledge, tested with 18 people" },
    story: "In a crisis it switches to high contrast and shows only what matters, even offline.",
    highlights: [
      "Usability scored 76.4 on the SUS scale.",
      "Calm mode builds good habits through streaks, points and badges.",
    ],
    underTheHood: [
      "Built solo in Flutter and Dart, designed for clarity so people can find critical information fast in a stressful moment.",
      "REST APIs deliver emergency alerts and safety updates.",
    ],
    tech: ["Flutter", "Dart", "SQLite", "REST APIs", "Figma"],
    links: { github: "https://github.com/riskilinardi/TogetherSafe" },
    image: "/projects/togethersafe-phones.webp",
    imageSize: { width: 970, height: 702 },
  },
  {
    id: "tracking-app",
    title: "Tracking App",
    label: ["In progress", "Personal", "Web app"],
    status: "in-progress",
    group: "everyone",
    // Its picture brings its own laptop and phone frames.
    type: "mobile",
    tagline: "A home tracker that stays right even when your family forgets to update it.",
    metric: {
      value: "4",
      label: "places to keep track of: pantry, fridge, freezer and household items",
    },
    story:
      "When it isn't sure something's still there, the picture goes blurry and it asks. I'm adding shared homes now, so the whole family sees the same shelves. It isn't online yet, so there's no demo to try.",
    highlights: [
      "The pictures show how much is left: a milk bottle empties, and eggs disappear one by one. 38 kinds of fruit, vegetables and herbs age too, like bananas getting spots.",
      "In a shared home, a list of recent changes shows who did what, and mistakes can be undone.",
      "What's at home feeds the rest: an idea for dinner tonight, a plan for the week, and a shopping list with only what's missing.",
    ],
    underTheHood: [
      "It's event sourced: the app saves what happened, like buying milk or using two eggs, and works out the shelves from that. Undo stays simple, and several devices can agree on one order of events.",
      "It works offline first. Changes are saved on the device and sent later, and the server numbers every event, so sending the same one twice changes nothing. For now that's a test server on my computer.",
      "The week plan is a beam search. It scores each dinner by what has to be bought and what it saves from going off, in under a tenth of a second on the device.",
      "Typed updates and pasted recipes are read by rules on the device, not by AI, so it's free, private and works without internet.",
      "The illustrations, about 195 foods and household things, are drawn in code as SVG.",
      "915 unit tests and 359 browser tests so far, covering screens from 320 pixels wide, use without internet and two people sharing one home.",
    ],
    tech: ["React", "TypeScript", "Vite", "Tailwind CSS", "Zustand", "IndexedDB", "PWA", "Vitest", "Playwright"],
    planned: ["Mobile app", "AWS", "Terraform", "GitHub Actions", "Python", "Claude API"],
    image: "/projects/tracking-app.webp",
    imageSize: { width: 1850, height: 1000 },
    imageAlt:
      "Tracking App at night on a laptop and a phone, with tonight's dinner idea and illustrated shelves of food.",
  },
  {
    id: "margam",
    title: "Margam",
    label: ["Event website"],
    group: "friends",
    // Mobile first. Its screenshot brings its own browser and phone frames.
    type: "mobile",
    tagline:
      "A storybook website that guests opened from a QR code at a friend's Bharatanatyam dance recital.",
    metric: { value: "125", label: "visitors, and 14 wishes from guests in the live guestbook" },
    story:
      "I built it solo in three weeks, with the dancer as my client and the show as a deadline that couldn't move.",
    highlights: [
      "Guests light a lamp, then swipe through it like a book: the programme, the meaning of each piece, the song lyrics with translations and her teachers.",
      "On the night, each wish appeared on every phone as soon as it was sent, and lit a lamp in an arch of 108.",
      "It went quiet on its own while she was on stage, and an admin page ran the rest of the evening from a phone: the guestbook, the music and its volume.",
    ],
    note: "The demo is a public sample: at her request, her story and thank-yous stay with the people who were there, and the wishes you'll see are samples.",
    underTheHood: [
      "The page turns are built from scratch: a page follows your finger, a flick carries it over, and a spring settles it the same way at any frame rate. 3D only switches on mid-turn, because iOS Safari won't scroll content inside it.",
      "Postgres row-level security and column grants in Supabase, so the database enforces the rules: guests can only add a name and a message, and only while the guestbook is open. Admins come from an allowlist checked in the database, not the page.",
      "Pages only subscribe to Supabase Realtime while they're near the one you're reading, which keeps it inside the free tier. The Supabase client loads on demand, so the lamp can be lit sooner on a weak signal.",
      "The lamp's sounds, from the match strike to the bell, are synthesised with the Web Audio API, so there's nothing to download. The music runs through Web Audio too, because iPhones ignore an audio element's own volume.",
      "After the show, I turned her privacy list into a demo mode behind one flag. With no database, a wish you write stays in your own browser, and Playwright confirmed the page talks to no backend at all.",
    ],
    tech: ["Next.js", "TypeScript", "Supabase", "Tailwind CSS", "Web Audio API"],
    links: {
      live: "https://sushma-margam-showcase.vercel.app/",
      github: "https://github.com/riskilinardi/sushma-margam-showcase",
    },
    image: "/projects/margam.webp",
    imageSize: { width: 1200, height: 900 },
  },
  {
    id: "howlennz",
    title: "Howlennz",
    label: ["Web app"],
    group: "friends",
    type: "web",
    tagline: "A fast portfolio for a Live2D artist, rebuilt from his slow Carrd page.",
    metric: { value: "0", label: "lines of code he has to touch to update it" },
    story: "He runs his gallery, commissions and details himself through a CMS.",
    highlights: [
      "Built in Next.js 14 with Sanity CMS.",
      "It looks right in Google and when shared on social media.",
    ],
    underTheHood: [
      "The Sanity content model covers the gallery, work history and contact details.",
      "A Cloudflare Pages and Sanity edge-runtime clash came up mid-deployment, so I debugged it and moved the site to Netlify without changing the stack.",
    ],
    tech: ["Next.js", "TypeScript", "Sanity CMS", "Tailwind CSS", "Netlify"],
    links: { live: "https://howlennz.netlify.app/" },
    image: "/projects/howlennz.webp",
    imageSize: { width: 1901, height: 847 },
  },
];

export const shippedProjects = projects.filter((p) => p.status !== "in-progress");
