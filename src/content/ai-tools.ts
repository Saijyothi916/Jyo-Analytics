// AI Learning Hub directory.
//
// Verification policy: pricing and free-plan availability are recorded ONLY
// when they were read from the provider's official pricing page. Anything not
// verified is marked "unverified" and links to the official pricing page.
// Administrators can update every field from the Admin panel.

export type Availability = "free" | "freemium" | "paid" | "unverified";

export interface AiToolContent {
  slug: string;
  name: string;
  provider: string;
  website: string;
  pricingUrl: string | null;
  category: string;
  description: string;
  features: string[];
  useCases: string[];
  roles: string[];
  availability: Availability;
  pricingNote: string;
  lastVerified: string | null; // ISO date the pricing information was checked
}

const VERIFIED_ON = "2026-12-09";
const UNVERIFIED_NOTE =
  "Pricing not yet verified by Jyo Analytics. Please check the official pricing page before subscribing.";

const ALL_TECH = [
  "Data Analyst", "Data Scientist", "Data Engineer", "Java Developer", "Python Developer",
  "Full Stack Developer", "Frontend Developer", "Backend Developer", "App Developer",
  "AI Engineer", "Machine Learning Engineer", "Cloud Engineer", "Cybersecurity Analyst",
];
const ALL_ROLES = [...ALL_TECH, "Business Analyst", "Digital Marketing Analyst", "UI/UX Designer", "SEO Specialist", "Meta Ads Specialist"];

export const AI_TOOLS: AiToolContent[] = [
  {
    slug: "chatgpt",
    name: "ChatGPT",
    provider: "OpenAI",
    website: "https://chatgpt.com",
    pricingUrl: "https://openai.com/chatgpt/pricing/",
    category: "Assistant",
    description:
      "General-purpose conversational AI assistant for writing, explaining concepts, brainstorming, coding help and analysing files you upload.",
    features: ["Conversational Q&A", "Writing and editing", "Code explanation", "File and data analysis"],
    useCases: ["Explain a concept simply", "Draft cover letters", "Debug code", "Practise interview answers"],
    roles: ALL_ROLES,
    availability: "unverified",
    pricingNote: UNVERIFIED_NOTE,
    lastVerified: null,
  },
  {
    slug: "openai-api-platform",
    name: "OpenAI API Platform",
    provider: "OpenAI",
    website: "https://platform.openai.com",
    pricingUrl: "https://openai.com/api/pricing/",
    category: "Developer API",
    description:
      "Developer platform for building applications on OpenAI models through an API, with documentation and SDKs.",
    features: ["Model API access", "SDKs", "Developer documentation", "Usage dashboard"],
    useCases: ["Build an AI feature into an app", "Prototype a chatbot", "Automate text processing"],
    roles: ["AI Engineer", "Machine Learning Engineer", "Full Stack Developer", "Backend Developer", "Python Developer", "Data Scientist"],
    availability: "unverified",
    pricingNote: UNVERIFIED_NOTE,
    lastVerified: null,
  },
  {
    slug: "claude",
    name: "Claude",
    provider: "Anthropic",
    website: "https://claude.ai",
    pricingUrl: "https://claude.com/pricing",
    category: "Assistant",
    description:
      "AI assistant from Anthropic for writing, analysis, research and coding, including working with long documents you share.",
    features: ["Long-document analysis", "Writing and editing", "Coding help", "Projects for organising work"],
    useCases: ["Summarise a long report", "Review your resume", "Explain code", "Plan a learning schedule"],
    roles: ALL_ROLES,
    availability: "freemium",
    pricingNote:
      "Free plan available. Pro: $20/month billed monthly, or $17/month billed annually. Higher tiers (Max, Ultra) are also listed. Source: official pricing page.",
    lastVerified: VERIFIED_ON,
  },
  {
    slug: "claude-code",
    name: "Claude Code",
    provider: "Anthropic",
    website: "https://claude.com/product/claude-code",
    pricingUrl: "https://claude.com/pricing",
    category: "Coding Agent",
    description:
      "Agentic coding tool from Anthropic that can read a codebase, edit files, run commands and help with debugging and refactoring.",
    features: ["Codebase understanding", "Multi-file edits", "Runs tests and commands", "Git workflows"],
    useCases: ["Fix a failing test", "Refactor a module", "Write documentation", "Explore an unfamiliar repository"],
    roles: ALL_TECH,
    availability: "unverified",
    pricingNote: UNVERIFIED_NOTE,
    lastVerified: null,
  },
  {
    slug: "gemini",
    name: "Gemini",
    provider: "Google",
    website: "https://gemini.google.com",
    pricingUrl: "https://gemini.google/subscriptions/",
    category: "Assistant",
    description:
      "Google's AI assistant for writing, research, planning and coding, with integrations across Google services.",
    features: ["Conversational assistant", "Writing help", "Coding help", "Google ecosystem integration"],
    useCases: ["Research a company before an interview", "Draft emails", "Explain technical topics"],
    roles: ALL_ROLES,
    availability: "unverified",
    pricingNote: UNVERIFIED_NOTE,
    lastVerified: null,
  },
  {
    slug: "notebooklm",
    name: "NotebookLM",
    provider: "Google",
    website: "https://notebooklm.google",
    pricingUrl: null,
    category: "Research",
    description:
      "AI research and note-taking tool that answers questions grounded in the sources you upload, such as PDFs, notes and documents.",
    features: ["Source-grounded answers", "Summaries", "Study guides", "Citations to your sources"],
    useCases: ["Study course notes", "Summarise documentation", "Prepare for interviews from job descriptions"],
    roles: ALL_ROLES,
    availability: "unverified",
    pricingNote: UNVERIFIED_NOTE,
    lastVerified: null,
  },
  {
    slug: "google-colab",
    name: "Google Colab",
    provider: "Google",
    website: "https://colab.research.google.com",
    pricingUrl: "https://colab.research.google.com/signup",
    category: "Notebook",
    description:
      "Hosted Jupyter notebook environment in the browser for Python, data analysis and machine learning, with built-in AI coding assistance.",
    features: ["Browser-based Python notebooks", "No local setup", "AI code assistance", "Easy sharing"],
    useCases: ["Practise pandas", "Train a small model", "Share an analysis notebook"],
    roles: ["Data Analyst", "Data Scientist", "Machine Learning Engineer", "AI Engineer", "Python Developer"],
    availability: "unverified",
    pricingNote: UNVERIFIED_NOTE,
    lastVerified: null,
  },
  {
    slug: "microsoft-copilot",
    name: "Microsoft Copilot",
    provider: "Microsoft",
    website: "https://copilot.microsoft.com",
    pricingUrl: "https://www.microsoft.com/en-us/microsoft-copilot/",
    category: "Assistant",
    description: "Microsoft's AI assistant for everyday questions, writing, summarising and planning.",
    features: ["Conversational assistant", "Writing and summarising", "Web-grounded answers"],
    useCases: ["Summarise an article", "Draft a LinkedIn post", "Plan a study week"],
    roles: ALL_ROLES,
    availability: "unverified",
    pricingNote:
      "The official page lists an individual plan starting from $6.99/month (shown as a reduced price). Free availability was not stated on that page.",
    lastVerified: VERIFIED_ON,
  },
  {
    slug: "microsoft-365-copilot",
    name: "Microsoft 365 Copilot",
    provider: "Microsoft",
    website: "https://www.microsoft.com/en-us/microsoft-365/copilot",
    pricingUrl: "https://www.microsoft.com/en-us/microsoft-365/copilot",
    category: "Productivity",
    description:
      "AI assistance inside Microsoft 365 apps such as Word, Excel, PowerPoint, Outlook and Teams.",
    features: ["Drafting in Word", "Formula and analysis help in Excel", "Slide creation in PowerPoint", "Meeting summaries"],
    useCases: ["Automate Excel analysis", "Draft reports", "Summarise meetings"],
    roles: ["Data Analyst", "Business Analyst", "Digital Marketing Analyst", "SEO Specialist", "Meta Ads Specialist"],
    availability: "unverified",
    pricingNote: UNVERIFIED_NOTE,
    lastVerified: null,
  },
  {
    slug: "power-bi-copilot",
    name: "Power BI (with Copilot)",
    provider: "Microsoft",
    website: "https://www.microsoft.com/en-us/power-platform/products/power-bi",
    pricingUrl: "https://www.microsoft.com/en-us/power-platform/products/power-bi/pricing",
    category: "Analytics",
    description:
      "Business intelligence platform for data modelling and dashboards. Copilot features can help write DAX, build report pages and summarise data, subject to licensing.",
    features: ["Interactive dashboards", "Data modelling", "DAX assistance with Copilot", "Report summaries"],
    useCases: ["Generate a DAX measure", "Draft a report page", "Explain a dashboard to stakeholders"],
    roles: ["Data Analyst", "Business Analyst", "Digital Marketing Analyst", "Data Engineer", "Meta Ads Specialist"],
    availability: "freemium",
    pricingNote:
      "Power BI: free account available; Power BI Pro $14.00 per user/month (paid yearly). Copilot is listed as included only with Fabric/Premium-level plans; Copilot pricing itself not verified.",
    lastVerified: VERIFIED_ON,
  },
  {
    slug: "github-copilot",
    name: "GitHub Copilot",
    provider: "GitHub",
    website: "https://github.com/features/copilot",
    pricingUrl: "https://github.com/features/copilot/plans",
    category: "Coding Assistant",
    description:
      "AI pair programmer inside your editor and on GitHub: code completions, chat, explanations and help with tests and reviews.",
    features: ["Inline code completions", "Chat in the editor", "Test generation help", "Pull request assistance"],
    useCases: ["Write unit tests", "Explain unfamiliar code", "Generate boilerplate", "Review a pull request"],
    roles: ALL_TECH,
    availability: "freemium",
    pricingNote:
      "Free plan available (2,000 completions/month). Pro: $10/month. Pro+ and Max tiers are also listed. Source: official plans page.",
    lastVerified: VERIFIED_ON,
  },
  {
    slug: "cursor",
    name: "Cursor",
    provider: "Anysphere",
    website: "https://cursor.com",
    pricingUrl: "https://cursor.com/pricing",
    category: "AI Code Editor",
    description:
      "AI-first code editor that can answer questions about your codebase and make multi-file edits from natural-language instructions.",
    features: ["Codebase-aware chat", "Multi-file edits", "AI completions", "Familiar editor experience"],
    useCases: ["Prototype an app", "Refactor code", "Understand a new project"],
    roles: ALL_TECH,
    availability: "unverified",
    pricingNote: UNVERIFIED_NOTE,
    lastVerified: null,
  },
  {
    slug: "hugging-face",
    name: "Hugging Face Hub",
    provider: "Hugging Face",
    website: "https://huggingface.co",
    pricingUrl: "https://huggingface.co/pricing",
    category: "Models & Datasets",
    description:
      "Community platform hosting open models, datasets and demo apps (Spaces), plus learning courses and libraries such as Transformers.",
    features: ["Open model hub", "Datasets", "Spaces for demos", "Free courses"],
    useCases: ["Try an open-source model", "Find a dataset for a project", "Publish a portfolio demo"],
    roles: ["AI Engineer", "Machine Learning Engineer", "Data Scientist", "Python Developer"],
    availability: "unverified",
    pricingNote:
      "PRO account: $9/month. Free CPU Basic and ZeroGPU Spaces hardware are listed. A free account plan was not explicitly stated on the pricing page.",
    lastVerified: VERIFIED_ON,
  },
  {
    slug: "canva-ai",
    name: "Canva (Magic Studio)",
    provider: "Canva",
    website: "https://www.canva.com",
    pricingUrl: "https://www.canva.com/pricing/",
    category: "Design",
    description:
      "Online design platform with AI features for generating and editing images, text and layouts for social posts, presentations and resumes.",
    features: ["AI image and text generation", "Templates", "Presentation design", "Brand kits"],
    useCases: ["Design a resume", "Create social media posts", "Build a portfolio presentation"],
    roles: ["Digital Marketing Analyst", "UI/UX Designer", "Business Analyst", "Meta Ads Specialist", "SEO Specialist"],
    availability: "unverified",
    pricingNote: UNVERIFIED_NOTE,
    lastVerified: null,
  },
  {
    slug: "figma-ai",
    name: "Figma AI",
    provider: "Figma",
    website: "https://www.figma.com",
    pricingUrl: "https://www.figma.com/pricing/",
    category: "Design",
    description:
      "AI features inside Figma for generating and editing designs and prototypes, renaming layers, and speeding up repetitive design work.",
    features: ["Design generation", "Prototype assistance", "Layer and content automation", "Collaboration"],
    useCases: ["Explore layout ideas", "Prototype an app screen", "Speed up design handoff"],
    roles: ["UI/UX Designer", "Frontend Developer", "App Developer"],
    availability: "unverified",
    pricingNote: UNVERIFIED_NOTE,
    lastVerified: null,
  },
];

export interface AiPromptContent {
  role: string;
  category: string;
  title: string;
  prompt: string;
  toolSlug?: string;
}

// Copy-ready prompts. Square brackets mark the parts users should replace.
export const AI_PROMPTS: AiPromptContent[] = [
  // Data Analyst
  { role: "Data Analyst", category: "SQL", title: "Write a SQL query from a question", prompt: "You are a senior data analyst. I have these tables: [paste table names and columns]. Write a PostgreSQL query that answers: [business question]. Explain each step in plain English and mention any assumptions." },
  { role: "Data Analyst", category: "Excel", title: "Automate an Excel task", prompt: "I have an Excel sheet with columns [list columns]. I need to [describe the task, e.g. flag late orders and summarise by region]. Give me the formulas step by step, and suggest a pivot table layout for the summary.", toolSlug: "microsoft-365-copilot" },
  { role: "Data Analyst", category: "Power BI", title: "Create a DAX measure", prompt: "In Power BI I have a Sales table with [columns] and a Date table marked as a date table. Write a DAX measure for [metric, e.g. year-over-year revenue growth %]. Explain how it works and how to format it.", toolSlug: "power-bi-copilot" },
  { role: "Data Analyst", category: "Python", title: "pandas data cleaning plan", prompt: "Here is a sample of my dataset: [paste 10 rows]. Write pandas code to clean it: fix data types, handle missing values sensibly, remove duplicates, and standardise text columns. Comment each step." },
  { role: "Data Analyst", category: "Storytelling", title: "Turn findings into a dashboard story", prompt: "These are my analysis findings: [paste findings]. My audience is [audience]. Suggest a one-page dashboard layout, the 3 most important charts, a headline for each, and a short recommendation." },
  { role: "Data Analyst", category: "Data Cleaning", title: "Find data quality issues", prompt: "Review this data profile: [paste column names, types, null counts and example values]. List likely data quality issues, how to check each one, and how to fix it." },
  // Data Scientist
  { role: "Data Scientist", category: "EDA", title: "Exploratory data analysis checklist", prompt: "I am starting EDA on a dataset about [topic] with columns [columns]. My target is [target]. Give me an EDA plan with specific plots and statistics to check, and the questions each answers." },
  { role: "Data Scientist", category: "Feature Engineering", title: "Brainstorm features", prompt: "For a [classification/regression] model predicting [target] from [describe data], suggest 15 candidate features, explain why each might help, and flag any that risk data leakage." },
  { role: "Data Scientist", category: "Model Evaluation", title: "Choose evaluation metrics", prompt: "My model predicts [target]; the classes are [balanced/imbalanced: ratio]. The business cost of a false positive is [x] and of a false negative is [y]. Which metrics should I use, and how should I pick a decision threshold?" },
  { role: "Data Scientist", category: "Research", title: "Summarise a research paper", prompt: "Summarise this paper for a practitioner: [paste abstract or text]. Include the problem, method, key results, limitations, and how I could try the idea on a small dataset." },
  { role: "Data Scientist", category: "Machine Learning", title: "Debug an underperforming model", prompt: "My [model type] gets [train score] on training and [validation score] on validation. Here is my pipeline: [paste code]. Diagnose likely causes and suggest experiments in priority order." },
  // Data Engineer
  { role: "Data Engineer", category: "Pipelines", title: "Design an ETL pipeline", prompt: "Design a daily pipeline that ingests [source] into [warehouse]. Cover extraction, idempotent loading, schema changes, data quality tests, and failure handling. Present it as steps plus a simple diagram in text." },
  { role: "Data Engineer", category: "SQL", title: "Optimise a slow query", prompt: "This PostgreSQL query is slow: [paste query]. Here is the EXPLAIN ANALYZE output: [paste]. Explain the bottleneck and propose indexes or rewrites, with trade-offs." },
  // Java Developer
  { role: "Java Developer", category: "Code Generation", title: "Generate a Spring Boot endpoint", prompt: "Create a Spring Boot REST controller, service and JPA repository for a [entity] with fields [fields]. Include validation, proper HTTP status codes and a global exception handler." , toolSlug: "github-copilot" },
  { role: "Java Developer", category: "Debugging", title: "Explain a stack trace", prompt: "Here is a Java stack trace and the related code: [paste]. Explain the root cause in simple terms, suggest a fix, and tell me how to prevent this class of bug." },
  { role: "Java Developer", category: "Unit Testing", title: "Write JUnit tests", prompt: "Write JUnit 5 tests with Mockito for this class: [paste class]. Cover normal cases, edge cases and error paths. Use descriptive test names." },
  { role: "Java Developer", category: "Documentation", title: "Write Javadoc and README", prompt: "Write clear Javadoc comments for this code and a short README section explaining how to use it: [paste code]." },
  { role: "Java Developer", category: "Code Review", title: "Review my Java code", prompt: "Act as a senior Java reviewer. Review this code for correctness, readability, performance and security: [paste code]. Prioritise the issues and show improved code for the top three." },
  // Python Developer
  { role: "Python Developer", category: "Code Generation", title: "Build a FastAPI endpoint", prompt: "Create a FastAPI endpoint for [feature] with Pydantic models, input validation, error handling and a pytest test. Explain the structure briefly." },
  { role: "Python Developer", category: "Automation", title: "Automate a repetitive task", prompt: "Write a Python script that [describe task, e.g. renames files in a folder by date and logs changes]. Make it safe to re-run, add a dry-run option, and explain how to schedule it." },
  // Full stack / Frontend / Backend
  { role: "Full Stack Developer", category: "Architecture", title: "Plan a full stack feature", prompt: "I am building [app] with [stack]. Plan the feature [feature]: database changes, API/server actions, UI components, validation, and tests. List the steps in implementation order." },
  { role: "Frontend Developer", category: "Accessibility", title: "Accessibility review of a component", prompt: "Review this React component for accessibility: [paste code]. Check keyboard navigation, labels, focus management, ARIA usage and colour contrast, then show the corrected code." },
  { role: "Frontend Developer", category: "UI", title: "Implement a responsive layout", prompt: "Build a responsive [component, e.g. pricing section] with React and Tailwind CSS. Mobile first, accessible, with hover and focus states. Explain the breakpoints you chose." },
  { role: "Backend Developer", category: "API Design", title: "Design a REST API", prompt: "Design a REST API for [domain]. List resources, endpoints, request/response examples, status codes, pagination, and authentication. Point out security considerations." },
  { role: "Backend Developer", category: "Security", title: "Security review of an endpoint", prompt: "Review this endpoint for security issues (injection, authorisation, validation, rate limiting, secrets): [paste code]. Rank the issues by severity and suggest fixes." },
  // Digital Marketing
  { role: "Digital Marketing Analyst", category: "SEO", title: "Keyword research starter", prompt: "I run [business] targeting [audience] in [location]. Suggest 20 keyword ideas grouped by search intent, with a content idea for each group. Note which ideas I should validate with real search data." },
  { role: "Digital Marketing Analyst", category: "Content", title: "Content calendar", prompt: "Create a 4-week content calendar for [brand] on [channels]. Goal: [goal]. Include post themes, formats, hooks and calls to action. Keep the tone [tone]." },
  { role: "Digital Marketing Analyst", category: "Campaigns", title: "Plan a marketing campaign", prompt: "Plan a [budget] campaign to [goal] for [product]. Include audience, channels, messaging, timeline, KPIs, and how I will measure success." },
  { role: "Digital Marketing Analyst", category: "Advertising", title: "Analyse ad performance", prompt: "Here is my ad performance data: [paste table with impressions, clicks, CTR, CPC, conversions, spend]. Identify what is working, what is not, and three specific optimisations to test." },
  { role: "Digital Marketing Analyst", category: "Segmentation", title: "Customer segmentation", prompt: "Using these customer attributes [list attributes], propose 4–6 customer segments, how to calculate them (e.g. RFM), and a tailored message for each segment." },
  // App Developer
  { role: "App Developer", category: "Prototyping", title: "Prototype an app idea", prompt: "Turn this app idea into an MVP plan: [idea]. List the core screens, the data model, navigation flow, and which features to postpone. Suggest a cross-platform stack." },
  { role: "App Developer", category: "API Integration", title: "Integrate a REST API", prompt: "Show me how to call [API] from a [Flutter/React Native] app with loading, error and empty states, and how to cache results for offline use." },
  { role: "App Developer", category: "Testing", title: "Write mobile app tests", prompt: "Write unit and widget/component tests for this screen: [paste code]. Cover loading, success, error and empty states." },
  { role: "App Developer", category: "Debugging", title: "Fix a crash", prompt: "My app crashes with this log: [paste]. Here is the relevant code: [paste]. Explain the cause and give a fix." },
  // AI / ML
  { role: "AI Engineer", category: "Evaluation", title: "Build an evaluation set", prompt: "I am building an AI feature that [describe]. Help me create an evaluation set: 20 representative test cases, including edge cases and adversarial inputs, plus grading criteria for each." },
  { role: "AI Engineer", category: "Retrieval", title: "Design a retrieval pipeline", prompt: "Design a retrieval-augmented Q&A system over [documents]. Cover chunking, embeddings, search, prompt structure, citation of sources, and how I will evaluate answer quality." },
  { role: "Machine Learning Engineer", category: "MLOps", title: "Productionise a model", prompt: "I have a trained [model] in a notebook. Give me a step-by-step plan to turn it into a production service: packaging, API, tests, monitoring, and retraining." },
  // Cloud / Security
  { role: "Cloud Engineer", category: "Infrastructure as Code", title: "Write Terraform", prompt: "Write Terraform for [infrastructure, e.g. a static website with CDN and HTTPS] on [cloud provider]. Use variables and outputs, follow least privilege, and explain each resource." },
  { role: "Cybersecurity Analyst", category: "Log Analysis", title: "Investigate suspicious logs", prompt: "Here are log entries: [paste sanitised logs]. Identify suspicious activity, map it to likely MITRE ATT&CK techniques, and suggest containment steps. Do not include real personal data." },
  // Business analyst / UI UX
  { role: "Business Analyst", category: "Requirements", title: "Write user stories", prompt: "Turn this requirement into user stories with acceptance criteria in Given/When/Then format: [paste requirement]. Flag any ambiguities I should clarify with stakeholders." },
  { role: "Business Analyst", category: "Process", title: "Map an as-is process", prompt: "Here is how a process works today: [describe]. Produce an as-is process outline with steps, owners and pain points, then propose a to-be process with expected benefits." },
  { role: "UI/UX Designer", category: "Research", title: "Plan user interviews", prompt: "I am designing [product] for [users]. Write a 30-minute user interview guide: goals, warm-up, 10 open-ended questions, and how to synthesise the findings." },
  { role: "UI/UX Designer", category: "Critique", title: "Critique a screen", prompt: "Critique this screen description/screenshot: [paste]. Evaluate hierarchy, spacing, typography, contrast, accessibility and clarity of the main action. Suggest specific improvements.", toolSlug: "figma-ai" },
  // SEO Specialist
  { role: "SEO Specialist", category: "Keyword Research", title: "Build a keyword map", prompt: "I run a website about [topic] for [audience] in [location]. Suggest 30 keyword ideas grouped by search intent (informational, commercial, transactional, local). Map each group to a page type and suggest a page title. Mark which ideas I must check in a real keyword tool for volume and difficulty." },
  { role: "SEO Specialist", category: "On-page SEO", title: "Optimise a page", prompt: "Here is a page's current title, meta description, headings and first 200 words: [paste]. The target keyword is [keyword] and the search intent is [intent]. Rewrite the title (under 60 characters) and meta description (under 155 characters), suggest a better heading structure, and list 5 internal links I should add." },
  { role: "SEO Specialist", category: "Technical SEO", title: "Explain Search Console issues", prompt: "Google Search Console shows these issues for my site: [paste issue names and example URLs]. Explain each issue in simple words, how serious it is, how to check it, and the fix, in priority order." },
  { role: "SEO Specialist", category: "Content", title: "Write a content brief", prompt: "Create an SEO content brief for the keyword [keyword] for [audience]. Include search intent, a suggested title, an H2/H3 outline, questions to answer, internal links to add, and how to make it more helpful than typical results. Do not invent statistics." },
  { role: "SEO Specialist", category: "Reporting", title: "Monthly SEO report", prompt: "Here is my monthly data: [paste clicks, impressions, CTR, average position, top pages and conversions]. Write a short monthly SEO report for a manager: what improved, what dropped and likely reasons, and 3 priorities for next month." },
  // Meta Ads Specialist
  { role: "Meta Ads Specialist", category: "Campaign Planning", title: "Plan a Meta ads campaign", prompt: "Plan a Facebook and Instagram campaign for [business/product] with a budget of [amount] per [day/month]. Goal: [goal]. Recommend the campaign objective, audience approach, budget split, ad formats, placements, and the metrics to watch in the first 7 days." },
  { role: "Meta Ads Specialist", category: "Ad Creative", title: "Write ad hooks and copy", prompt: "Write 5 scroll-stopping hooks and 3 short ad copy variations (primary text, headline and call to action) for [product] aimed at [audience]. Main benefit: [benefit]. Tone: [tone]. Keep claims honest and follow Meta's advertising policies." },
  { role: "Meta Ads Specialist", category: "Optimisation", title: "Diagnose a struggling campaign", prompt: "My Meta campaign data for the last [days] days: [paste spend, impressions, CPM, CTR, CPC, conversions, CPA, ROAS and frequency by ad set and ad]. Explain what the numbers suggest, the most likely problems (audience, creative, offer, landing page or tracking), and 3 tests to run next." },
  { role: "Meta Ads Specialist", category: "Testing", title: "Creative testing plan", prompt: "Create a 2-week creative testing plan for [product] on Meta ads with a budget of [amount]. Include what to test (hooks, formats, angles), how to structure the test, how long to run it, and how to decide the winner." },
  { role: "Meta Ads Specialist", category: "Tracking", title: "Check my conversion tracking", prompt: "I sell [product] on [website platform]. Explain step by step how to check that my Meta Pixel and conversion events are set up correctly, what each standard event means for my funnel, and common tracking mistakes to avoid." },
  // Career (everyone)
  { role: "All Roles", category: "Career Comeback", title: "Explain a career break confidently", prompt: "I took a career break from [year] to [year] because of [reason you are comfortable sharing]. During that time I [skills, volunteering, learning]. Help me write a short, confident, honest explanation for interviews and for my resume summary." },
  { role: "All Roles", category: "Resume", title: "Tailor my resume to a job", prompt: "Here is my resume: [paste]. Here is the job description: [paste]. Suggest specific edits so my resume matches the role honestly, rewrite my summary, and list keywords I am missing." },
  { role: "All Roles", category: "Interview", title: "Mock interview", prompt: "Act as an interviewer for a [role] position. Ask me one question at a time, wait for my answer, then give feedback on structure, clarity and content before asking the next question." },
  { role: "All Roles", category: "Learning", title: "Create a weekly study plan", prompt: "I want to become a [role]. I can study [hours] hours per day on [days]. My current level is [level]. Create a 4-week study plan with daily tasks, small projects, and review days." },
  { role: "All Roles", category: "LinkedIn", title: "Write my LinkedIn headline and About section", prompt: "I am returning to work as a [target role]. My strengths are [strengths] and my recent learning includes [skills/projects]. Write 3 headline options and an About section of about 150 words in a warm, confident tone." },
];
