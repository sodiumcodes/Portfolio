// All personal content in one place. Facts come from the owner's resume (December 2026); TaskFlow
// and RetailPulse are not on it and keep the owner's earlier details. Never invent anything here.

export const about = {
  // The About section shows only this heading, the intro and the education cards.
  // Each part of the heading stays on one line; phones stack them.
  heading: ['From ideas', 'to','smart solutions'],
  intro:
    "I'm Naina, and my favourite moment is when an idea stops being a sketch and becomes a link you can open. I build full-stack web apps with React and Node.js, and AI agents that search, read, write, then question their own work. I once built an AI tutor alone in 180 minutes and finished runner-up. Between projects, you'll find me solving DSA problems or helping run a college event.",
  email: 'nainadugar.official@gmail.com', // shown in Contact at the owner's request (2026-12-14)
  open: 'Open to internships and full-time roles',
  education: [
    {
      school: 'Indian Institute of Technology Patna',
      program: 'B.Sc. Computer Science & Data Analytics',
      years: '2024 – 2027',
    },
    { school: 'PW IOI', program: 'Skills Program', years: '2024 – 2028' },
  ],
  links: [
    { label: 'GitHub', url: 'https://github.com/sodiumcodes' },
    { label: 'LinkedIn', url: 'https://linkedin.com/in/nainadugar' },
    { label: 'LeetCode', url: 'https://leetcode.com/u/sodiumcodes/' },
    { label: 'GeeksforGeeks', url: 'https://www.geeksforgeeks.org/profile/sodiumcodes' },
  ],
  // The owner's Google Doc (also linked from the top bar in index.html). The PDF stays off GitHub.
  resume:
    'https://docs.google.com/document/d/1ZTDYSXBhKJdQ0tzVCfO_k-Ir_0YlQthtHQmTl7ctfqA/edit?usp=sharing',
};

// The Skills page: one box per group, exactly as grouped on the resume. `wide` boxes take more room.
export const skills = [
  { group: 'Languages', items: ['Python', 'JavaScript'] },
  {
    group: 'AI / Generative AI',
    wide: true,
    items: [
      'Large Language Models (LLMs)',
      'AI Agents',
      'Multi-Agent Workflows',
      'Tool Calling',
      'Embeddings',
      'Vector Databases',
      'Retrieval-Augmented Generation (RAG)',
      'Semantic Search',
      'LangChain',
    ],
  },
  { group: 'Frontend', items: ['React.js'] },
  { group: 'Backend', items: ['Express.js', 'REST APIs', 'JWT'] },
  { group: 'Databases', items: ['MongoDB', 'Supabase', 'Neon'] },
  { group: 'Tools', items: ['Git', 'GitHub', 'Postman', 'VS Code'] },
];

// The Wins carousel. Every number is from the resume.
// Looping order: each card's neighbours are the ones beside it here. `start` is in the
// center when the section first appears.
export const achievements = [
  {
    label: 'PromptWars · Solo hackathon',
    value: 'Runner-up',
    points: [
      'Google for Developers × Hack2skill',
      'Among 15 finalists, 100+ participants',
      'Built and deployed an AI Socratic tutor in 180 minutes',
    ],
  },
  {
    label: 'Second Coding Dojo',
    value: 'Winner',
    points: ['Intra-college coding competition'],
    start: true,
  },
  {
    label: 'Problem solving',
    value: '500+',
    points: ['DSA and competitive programming problems', '200+ each on LeetCode and GeeksforGeeks'],
  },
  {
    label: 'College events',
    value: '6',
    points: ['Organized and hosted', 'Technical and cultural events', 'Coordinated teams and participants'],
  },
];

// The contact photo, shown whole. Replace the file and the frame takes the new photo's shape.
export const photo = 'assets/profile/me.jpg';

// Spiral order. `color` is the card's background, `ink` its text, `accent` the dot used in the
// interface (light enough to read on the night background). All from the landing palette.
// `layout`: band | side | full need a photo; dots draws a dot field instead.
export const projects = [
  {
    title: 'NoTalk-OnlyFood',
    headline: 'Just say what / you crave.',
    kind: 'Cafe chatbot',
    summary: 'A cafe chatbot that turns “spicy veg under 200” into dish cards you add to the cart in one tap.',
    highlights: [
      'One chat replaces menu browsing: customers find items, place an order or cancel it.',
      'Live for 5 demo cafes and 175 dishes on Vercel, Render and Neon.',
      'A staff dashboard manages the incoming orders.',
    ],
    stack: ['Next.js', 'FastAPI', 'LangGraph', 'Neon'],
    demo: 'https://notalk-onlyfood.vercel.app',
    repo: 'https://github.com/sodiumcodes/restro-bot',
    image: 'assets/projects/notalk-onlyfood.webp',
    layout: 'band',
    color: '#d9cfae',
    ink: '#0f110d',
    accent: '#d9cfae',
    fy: 0,
  },
  {
    title: 'Socially',
    headline: 'Campus, / connected.',
    kind: 'Full-stack web app',
    summary: 'A full-stack social platform where each feed depends on your campus, batch and branch.',
    highlights: [
      'Authentication, user profiles, personalized feeds and RESTful APIs.',
      'Modular backend built from controllers, routes, middlewares and database models.',
      'Authorization and feed visibility based on campus, batch and branch.',
    ],
    stack: ['React', 'Node.js', 'Express', 'Supabase'],
    demo: 'https://socially-nine-psi.vercel.app',
    repo: 'https://github.com/sodiumcodes/Socially',
    image: 'assets/projects/socially.webp',
    layout: 'full',
    color: '#7fa8a3',
    ink: '#0f110d',
    accent: '#7fa8a3',
    fy: 0.4,
  },
  {
    title: 'TaskFlow',
    headline: 'Every task, / start to done.',
    kind: 'Full-stack web app',
    summary: 'A full-stack task manager with protected routes, profiles and secure image uploads.',
    highlights: [
      'RESTful APIs for the whole task lifecycle.',
      'JWT authentication, protected routes, user profiles and secure image uploads with ImageKit.',
    ],
    stack: ['React', 'Express', 'MongoDB', 'ImageKit'],
    demo: 'https://modern-task-flow.vercel.app/',
    repo: 'https://github.com/sodiumcodes/Task-Flow',
    image: 'assets/projects/taskflow.webp',
    layout: 'side',
    color: '#2b3527',
    ink: '#f0e5c8',
    accent: '#a9bc96',
    fy: 0.5,
  },
  {
    title: 'AI_Tutor',
    headline: 'Built solo / in 180 minutes.',
    kind: 'Hackathon build',
    summary:
      'An AI Socratic tutor that teaches binary search by asking you to think it through.',
    highlights: [
      'Runner-up in PromptWars, a solo hackathon by Google for Developers × Hack2skill.',
      'Among 15 finalists, with 100+ participants.',
      'Built and deployed in 180 minutes.',
    ],
    stack: [], // TODO: not on the resume, the owner to confirm
    demo: 'https://bs-ai-tutor.vercel.app/',
    repo: 'https://github.com/sodiumcodes/ai_tutor',
    image: 'assets/projects/aitutor.webp',
    layout: 'band',
    color: '#7f8a6a',
    ink: '#0f110d',
    accent: '#9aa682',
    fy: 0.45,
  },
  {
    title: 'InsightFlow-AI',
    headline: 'Search, read, / write, critique.',
    kind: 'AI agents',
    summary: 'An AI research assistant that searches, reads, writes and then critiques its own work.',
    highlights: [
      'Orchestrates multi-step LLM workflows for search, extraction, generation and critique.',
      'Tool calling lets the agents search and extract information from web sources.',
      'A critic agent evaluates the generated output and gives structured feedback.',
    ],
    stack: ['Python', 'LangChain', 'Groq', 'Tavily', 'BeautifulSoup', 'Streamlit'],
    demo: 'https://insight-flow-ai-001.streamlit.app/',
    repo: 'https://github.com/sodiumcodes/InsightFlow-AI',
    image: 'assets/projects/insightflow.webp',
    layout: 'band',
    color: '#f0e5c8',
    ink: '#0f110d',
    accent: '#f0e5c8',
    fy: 0.45,
  },
  {
    title: 'RetailPulse',
    headline: 'Sales, / made readable.',
    kind: 'Data analytics',
    summary:
      'E-commerce sales and customer analytics on the Online Retail II dataset, as an interactive dashboard.',
    highlights: [
      'Cleaned and transformed raw transactional e-commerce data.',
      'Sales trends, product performance, customer behaviour and geography, with country and year filters.',
    ],
    stack: ['Python', 'Pandas', 'Streamlit'],
    demo: 'https://dashboard-retail-pulse.vercel.app',
    repo: 'https://github.com/sodiumcodes/RetailPulse',
    image: 'assets/projects/retailpulse.webp',
    layout: 'full',
    color: '#c9d4b8',
    ink: '#0f110d',
    accent: '#c9d4b8',
    fy: 0.35,
  },
];
