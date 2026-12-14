// All personal content in one place. Facts come from the owner's resume and the previous
// site's content/resume.json (git stash). Never invent anything here: use a clear TODO.

export const about = {
  // The About section shows only this heading, the intro and the education cards.
  // Each part of the heading stays on one line; phones stack them.
  heading: ['From ideas', 'to','smart solutions'],
  intro:
    "I'm Naina, and my favourite moment is when an idea stops being a sketch and becomes a link you can open. I build full-stack web apps with React and Node.js, and AI agents that search, read, write, then question their own work. I once built an AI tutor alone in 180 minutes and finished runner-up. Between projects, you'll find me solving DSA problems or helping run a college event.",
  lead: 'I build full-stack web apps and LLM-powered agents.',
  summary: [
    'I am a Computer Science and Data Analytics student who likes taking an idea all the way to a working, deployed product: React on the front, Node.js and Express behind it, and LangChain agents where AI earns its place.',
    'Away from projects I practise data structures and algorithms, compete in hackathons and organise college events.',
  ],
  location: 'Bengaluru, India',
  email: 'nainadugar.official@gmail.com', // shown in Contact at the owner's request (2026-12-14)
  open: 'Open to internships and full-time roles',
  stats: [
    { value: '500+', label: 'DSA problems solved' },
    { value: '2nd', label: 'PromptWars hackathon' },
    { value: '6', label: 'College events hosted' },
  ],
  education: [
    {
      school: 'Indian Institute of Technology Patna',
      program: 'B.Sc. Computer Science & Data Analytics',
      years: '2025 – 2027',
    },
    { school: 'PW IOI Bengaluru', program: 'Skills Programme', years: '2024 – 2028' },
  ],
  skills: [
    { group: 'Languages', items: ['Python', 'JavaScript', 'TypeScript'] },
    { group: 'Frontend', items: ['React.js'] },
    { group: 'Backend', items: ['Node.js', 'Express.js', 'REST APIs', 'JWT'] },
    { group: 'Databases', items: ['MongoDB', 'Supabase'] },
    {
      group: 'AI',
      items: ['LangChain', 'LLMs', 'AI Agents', 'Tool Calling', 'Embeddings', 'Vector DBs', 'RAG'],
    },
    { group: 'Data', items: ['Pandas', 'Streamlit', 'BeautifulSoup'] },
    { group: 'Tools', items: ['Git', 'GitHub', 'Postman'] },
  ],
  achievements: [
    {
      title: '2nd place, PromptWars @ PW IOI',
      text: 'Google for Developers × Hack2skill solo 180-minute AI prototyping hackathon. Built AI_Tutor, judged by AI evaluation and a live jury demo.',
    },
    {
      title: '500+ DSA problems solved',
      text: 'Including 200+ each on LeetCode and GeeksforGeeks.',
    },
    { title: 'Winner, Second Coding Dojo', text: 'Intra-college coding competition.' },
    {
      title: 'Organised and hosted 6 college events',
      text: 'Coordinated teams and participants across technical and cultural events.',
    },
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

// Spiral order. `color` is the card's background, `ink` its text, `accent` the dot used in the
// interface (light enough to read on the night background). All from the landing palette.
// `layout`: band | side | full need a photo; dots draws a dot field instead.
// The Achievements carousel, after the projects. Every number is from the resume.
// Looping order: each card's neighbours are the ones beside it here. `start` is in the
// center when the section first appears.
export const achievements = [
  {
    label: 'PromptWars @ PW IOI',
    value: 'Runner-up',
    points: [
      'Solo, 180-minute AI prototyping hackathon',
      'Google for Developers × Hack2skill',
      'Built AI_Tutor, judged by AI and a live jury',
    ],
  },
  {
    label: 'Coding Dojo, Second Edition',
    value: 'Winner',
    points: ['Intra-college coding competition'],
    start: true,
  },
  {
    label: 'Problem solving',
    value: '500+',
    points: ['Data structures and algorithms', 'Practised across LeetCode and GeeksforGeeks'],
  },
  {
    label: 'College events',
    value: '6',
    points: ['Organised and hosted', 'Technical and cultural events', 'Coordinated teams and participants'],
  },
];

// The contact photo, shown whole. Replace the file and the frame takes the new photo's shape.
export const photo = 'assets/profile/me.jpg';

export const projects = [
  {
    title: 'Socially',
    headline: 'Campus, / connected.',
    kind: 'Full-stack web app',
    summary: 'A campus-centric social platform with personalised feeds, profiles, likes and comments.',
    highlights: [
      'Audience-based post visibility and feed filtering across campuses, batches and branches.',
      'Modular MVC backend with JWT authentication, centralised error handling and cursor-based feed pagination.',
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
    title: 'InsightFlow-AI',
    headline: 'Search, read, / write, critique.',
    kind: 'AI agents',
    summary: 'An AI research assistant that searches, reads, writes and then critiques its own work.',
    highlights: [
      'Orchestrates multi-step LLM workflows for search, extraction, generation and critique.',
      'Tool calling lets the agents search and extract information from web sources; a critic agent gives structured feedback.',
    ],
    stack: ['LangChain', 'Groq', 'Tavily', 'BeautifulSoup'],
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
  {
    title: 'AI_Tutor',
    headline: 'Built solo / in 180 minutes.',
    kind: 'Hackathon build',
    summary:
      'An AI-powered learning companion that teaches Binary Search by asking you to think it through.',
    highlights: [
      '2nd place at PromptWars @ PW IOI, a Google for Developers × Hack2skill solo AI prototyping hackathon.',
      'Judged by AI evaluation and a live jury demo.',
    ],
    stack: [], // TODO: the owner to confirm AI_Tutor's stack
    demo: 'https://bs-ai-tutor.vercel.app/',
    repo: null,
    image: 'assets/projects/aitutor.webp',
    layout: 'band',
    color: '#7f8a6a',
    ink: '#0f110d',
    accent: '#9aa682',
    fy: 0.45,
  },
  {
    title: 'ShelfLife',
    headline: 'Books, members, / borrowing.',
    kind: 'Full-stack web app',
    summary: 'A college library management platform for books, members and borrowing workflows.',
    highlights: [
      'React and TypeScript front end with typed, reusable table and select components.',
      'Express and MongoDB backend with JWT authentication and Joi validation.',
    ],
    stack: ['React', 'TypeScript', 'Express', 'MongoDB'],
    demo: null,
    repo: 'https://github.com/sodiumcodes/sem-4-fsd-project',
    image: null,
    layout: 'dots',
    color: '#24403c',
    ink: '#c9d4b8',
    accent: '#7fa8a3',
    fy: 0.5,
  },
  {
    title: 'Book Store',
    headline: 'Shelves, / by genre.',
    kind: 'Front end',
    summary: 'A multi-page book store front end with separate genre pages.',
    highlights: ['Static HTML pages for browsing books by genre.'],
    stack: ['HTML'],
    demo: null,
    repo: 'https://github.com/sodiumcodes/Book-Store-App-',
    image: null,
    layout: 'dots',
    color: '#1b2018',
    ink: '#f0e5c8',
    accent: '#d9cfae',
    fy: 0.5,
  },
];
