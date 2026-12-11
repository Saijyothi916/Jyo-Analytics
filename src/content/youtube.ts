// Free YouTube channels, used as reference videos on each career roadmap.
// Every URL was checked against youtube.com on 2026-12-10 and returned the
// named channel. `paths` lists the career path slugs the channel supports.

export interface YouTubeChannel {
  title: string;
  url: string;
  description: string;
  paths: string[];
}

const ALL_TECH = [
  "data-analyst", "data-scientist", "data-engineer", "java-developer", "python-developer",
  "full-stack-developer", "frontend-developer", "backend-developer", "app-developer",
  "ai-engineer", "machine-learning-engineer", "cloud-engineer", "cybersecurity-analyst",
];

export const YOUTUBE_CHANNELS: YouTubeChannel[] = [
  // Full-length courses (single videos), chosen by the site owner
  { title: "SQL Course for Beginners (Programming with Mosh)", url: "https://www.youtube.com/watch?v=7S_tz1z_5bA", description: "Full course: learn SQL from scratch in one video.", paths: ["data-analyst", "data-scientist", "data-engineer", "backend-developer", "business-analyst"] },
  { title: "Learn Power BI in 7 Hours (Satish Dhawale)", url: "https://www.youtube.com/watch?v=KdC5R7oPCAI", description: "Full course: Power BI from beginner to advanced, with a dashboard project.", paths: ["data-analyst", "business-analyst", "digital-marketing-analyst"] },
  { title: "Excel for Data Analysis in 4 Hours (Chandoo)", url: "https://www.youtube.com/watch?v=7QNgqq154gE", description: "Full course: Excel for data analysis, with free practice files.", paths: ["data-analyst", "business-analyst", "digital-marketing-analyst"] },
  { title: "Digital Marketing Full Course (Simplilearn)", url: "https://www.youtube.com/watch?v=qnBhOVH1QQ8&list=PLEiEAq2VkUUJpNuSQGmZIX_hIYnBV6Dna", description: "Full course and playlist: digital marketing for beginners.", paths: ["digital-marketing-analyst", "seo-specialist", "meta-ads-specialist"] },
  { title: "UI UX Design Full Course (Simplilearn)", url: "https://www.youtube.com/watch?v=h87xnT004Aw", description: "Full course: UI/UX design from the basics.", paths: ["ui-ux-designer", "frontend-developer"] },

  // Everyone in tech
  { title: "freeCodeCamp.org", url: "https://www.youtube.com/@freecodecamp", description: "Long, free full courses on programming, data, cloud, security and more.", paths: ALL_TECH },
  { title: "CS50 (Harvard)", url: "https://www.youtube.com/cs50", description: "Harvard's free computer science lectures, including Python, SQL, web and AI.", paths: ["python-developer", "full-stack-developer", "frontend-developer", "backend-developer", "ai-engineer"] },
  { title: "Programming with Mosh", url: "https://www.youtube.com/@programmingwithmosh", description: "Clear beginner-friendly tutorials on Python, Java, JavaScript and more.", paths: ["python-developer", "java-developer", "frontend-developer", "backend-developer"] },

  // Data
  { title: "Alex The Analyst", url: "https://www.youtube.com/@AlexTheAnalyst", description: "SQL, Excel, Tableau, Power BI, portfolio projects and data analyst career advice.", paths: ["data-analyst", "business-analyst"] },
  { title: "Luke Barousse", url: "https://www.youtube.com/@LukeBarousse", description: "Data analytics skills, tools and project walkthroughs.", paths: ["data-analyst", "data-scientist"] },
  { title: "Data with Baraa", url: "https://www.youtube.com/@DataWithBaraa", description: "Step-by-step SQL and data warehouse courses.", paths: ["data-analyst", "data-engineer"] },
  { title: "Leila Gharani", url: "https://www.youtube.com/@LeilaGharani", description: "Excel formulas, pivot tables, dashboards and Microsoft 365 tips.", paths: ["data-analyst", "business-analyst", "digital-marketing-analyst"] },
  { title: "Guy in a Cube", url: "https://www.youtube.com/@GuyInACube", description: "Power BI tips, DAX and data modelling.", paths: ["data-analyst", "business-analyst"] },
  { title: "Kevin Stratvert", url: "https://www.youtube.com/@KevinStratvert", description: "Simple tutorials for Excel, Power BI and everyday Microsoft tools.", paths: ["business-analyst", "digital-marketing-analyst"] },
  { title: "StatQuest with Josh Starmer", url: "https://www.youtube.com/@statquest", description: "Statistics and machine learning ideas explained simply.", paths: ["data-analyst", "data-scientist", "machine-learning-engineer"] },
  { title: "Ken Jee", url: "https://www.youtube.com/@KenJee_ds", description: "Data science projects, learning paths and career advice.", paths: ["data-scientist"] },
  { title: "Corey Schafer", url: "https://www.youtube.com/@coreyms", description: "In-depth Python tutorials, including pandas and Flask.", paths: ["python-developer", "data-scientist", "data-engineer"] },
  { title: "Seattle Data Guy", url: "https://www.youtube.com/@SeattleDataGuy", description: "Data engineering concepts, tools and career advice.", paths: ["data-engineer"] },
  { title: "DataTalksClub", url: "https://www.youtube.com/@DataTalksClub", description: "Free data engineering, ML and MLOps zoomcamp courses.", paths: ["data-engineer", "machine-learning-engineer"] },

  // AI / ML
  { title: "Krish Naik", url: "https://www.youtube.com/@krishnaik06", description: "Machine learning, deep learning and generative AI tutorials.", paths: ["data-scientist", "machine-learning-engineer", "ai-engineer"] },
  { title: "3Blue1Brown", url: "https://www.youtube.com/@3blue1brown", description: "Visual explanations of the maths behind neural networks.", paths: ["data-scientist", "machine-learning-engineer", "ai-engineer"] },
  { title: "Andrej Karpathy", url: "https://www.youtube.com/@AndrejKarpathy", description: "Build neural networks and language models from scratch.", paths: ["ai-engineer", "machine-learning-engineer"] },
  { title: "DeepLearningAI", url: "https://www.youtube.com/@Deeplearningai", description: "Talks and short lessons on machine learning and generative AI.", paths: ["ai-engineer", "machine-learning-engineer", "data-scientist"] },
  { title: "Anthropic", url: "https://www.youtube.com/@anthropic-ai", description: "Official videos on building with Claude, prompting and AI safety.", paths: ["ai-engineer"] },
  { title: "sentdex", url: "https://www.youtube.com/@sentdex", description: "Practical Python and machine learning programming.", paths: ["python-developer", "machine-learning-engineer"] },
  { title: "IBM Technology", url: "https://www.youtube.com/@IBMTechnology", description: "Short whiteboard explainers on AI, cloud and security concepts.", paths: ["ai-engineer", "cloud-engineer", "cybersecurity-analyst"] },

  // Java
  { title: "Java (official)", url: "https://www.youtube.com/@java", description: "The official Java channel: language updates and tutorials.", paths: ["java-developer"] },
  { title: "Telusko", url: "https://www.youtube.com/@Telusko", description: "Java, Spring Boot and programming fundamentals.", paths: ["java-developer"] },
  { title: "Amigoscode", url: "https://www.youtube.com/@amigoscode", description: "Java, Spring Boot and backend development courses.", paths: ["java-developer", "backend-developer"] },

  // Web
  { title: "Traversy Media", url: "https://www.youtube.com/@TraversyMedia", description: "Crash courses and projects for web development.", paths: ["full-stack-developer", "frontend-developer", "backend-developer"] },
  { title: "Fireship", url: "https://www.youtube.com/@Fireship", description: "Fast, high-level overviews of web, app and cloud technologies.", paths: ["full-stack-developer", "frontend-developer", "backend-developer", "app-developer", "cloud-engineer"] },
  { title: "Kevin Powell", url: "https://www.youtube.com/@KevinPowell", description: "Everything CSS: layout, responsive design and best practices.", paths: ["frontend-developer", "ui-ux-designer"] },
  { title: "Web Dev Simplified", url: "https://www.youtube.com/@WebDevSimplified", description: "JavaScript and React concepts explained simply.", paths: ["frontend-developer", "full-stack-developer"] },
  { title: "Net Ninja", url: "https://www.youtube.com/@NetNinja", description: "Step-by-step playlists on JavaScript, React, Node and more.", paths: ["frontend-developer", "full-stack-developer", "app-developer"] },
  { title: "Hussein Nasser", url: "https://www.youtube.com/@hnasr", description: "Backend engineering, databases and networking in depth.", paths: ["backend-developer"] },
  { title: "ByteByteGo", url: "https://www.youtube.com/@ByteByteGo", description: "System design explained with clear animations.", paths: ["backend-developer", "full-stack-developer", "cloud-engineer"] },

  // Apps
  { title: "Flutter (official)", url: "https://www.youtube.com/@flutterdev", description: "Official Flutter tutorials and widget guides.", paths: ["app-developer"] },
  { title: "Android Developers (official)", url: "https://www.youtube.com/@AndroidDevelopers", description: "Official Android and Jetpack Compose videos.", paths: ["app-developer"] },
  { title: "Philipp Lackner", url: "https://www.youtube.com/@PhilippLackner", description: "Android and Kotlin app development.", paths: ["app-developer"] },
  { title: "Codevolution", url: "https://www.youtube.com/@Codevolution", description: "React, React Native and Next.js tutorial series.", paths: ["app-developer", "frontend-developer"] },

  // Cloud
  { title: "TechWorld with Nana", url: "https://www.youtube.com/@TechWorldwithNana", description: "DevOps, Docker, Kubernetes and CI/CD for beginners.", paths: ["cloud-engineer", "backend-developer"] },
  { title: "Microsoft Azure (official)", url: "https://www.youtube.com/@MicrosoftAzure", description: "Official Azure product and learning videos.", paths: ["cloud-engineer"] },
  { title: "Google Cloud Tech (official)", url: "https://www.youtube.com/@googlecloudtech", description: "Official Google Cloud tutorials and explainers.", paths: ["cloud-engineer", "data-engineer"] },

  // Security
  { title: "Professor Messer", url: "https://www.youtube.com/@professormesser", description: "Free CompTIA Security+, Network+ and A+ training.", paths: ["cybersecurity-analyst"] },
  { title: "NetworkChuck", url: "https://www.youtube.com/@NetworkChuck", description: "Networking, Linux and security made approachable.", paths: ["cybersecurity-analyst", "cloud-engineer"] },
  { title: "John Hammond", url: "https://www.youtube.com/@_JohnHammond", description: "Malware analysis, CTFs and hands-on security.", paths: ["cybersecurity-analyst"] },
  { title: "David Bombal", url: "https://www.youtube.com/@davidbombal", description: "Networking and ethical hacking tutorials and interviews.", paths: ["cybersecurity-analyst"] },
  { title: "Christian Lempa", url: "https://www.youtube.com/@ChristianLempa", description: "Homelab, DevOps and IT security tutorials.", paths: ["cybersecurity-analyst"] },

  // Business analysis
  { title: "The BA Guide (Jeremy Aschenbrenner)", url: "https://www.youtube.com/@TheBAGuide", description: "Business analysis skills, techniques and career advice.", paths: ["business-analyst"] },
  { title: "Adriana Girdler", url: "https://www.youtube.com/@AdrianaGirdler", description: "Process improvement, project management and business analysis.", paths: ["business-analyst"] },

  // Marketing
  { title: "Google Analytics (official)", url: "https://www.youtube.com/@googleanalytics", description: "Official Google Analytics tutorials.", paths: ["digital-marketing-analyst", "seo-specialist", "meta-ads-specialist"] },
  { title: "Google Search Central (official)", url: "https://www.youtube.com/@GoogleSearchCentral", description: "Official guidance on SEO and how Google Search works.", paths: ["digital-marketing-analyst", "seo-specialist"] },
  { title: "Ahrefs", url: "https://www.youtube.com/@AhrefsCom", description: "SEO, keyword research and content marketing tutorials.", paths: ["digital-marketing-analyst", "seo-specialist"] },
  { title: "Semrush", url: "https://www.youtube.com/@Semrush", description: "SEO, content and digital marketing lessons.", paths: ["digital-marketing-analyst", "seo-specialist"] },
  { title: "HubSpot Marketing", url: "https://www.youtube.com/@HubSpotMarketing", description: "Inbound marketing, email and social media strategy.", paths: ["digital-marketing-analyst", "meta-ads-specialist"] },
  { title: "Think with Google", url: "https://www.youtube.com/@ThinkWithGoogle", description: "Marketing insights and consumer research from Google.", paths: ["digital-marketing-analyst"] },

  // SEO
  { title: "Moz", url: "https://www.youtube.com/@Moz", description: "SEO lessons, including the long-running Whiteboard Friday series.", paths: ["seo-specialist"] },
  { title: "Neil Patel", url: "https://www.youtube.com/neilpatel", description: "SEO and digital marketing tips for growing website traffic.", paths: ["seo-specialist", "digital-marketing-analyst"] },
  { title: "Nathan Gotch", url: "https://www.youtube.com/@NathanGotch", description: "Practical SEO tutorials: keywords, content and ranking.", paths: ["seo-specialist"] },

  // Meta Ads
  { title: "Ben Heath", url: "https://www.youtube.com/@BenHeath", description: "Facebook and Instagram ads tutorials and strategy.", paths: ["meta-ads-specialist"] },
  { title: "Jon Loomer", url: "https://www.youtube.com/@JonLoomer", description: "In-depth Meta advertising tutorials and Ads Manager walkthroughs.", paths: ["meta-ads-specialist"] },
  { title: "Surfside PPC", url: "https://www.youtube.com/@SurfsidePPC", description: "Step-by-step tutorials for Facebook, Instagram and Google ads.", paths: ["meta-ads-specialist", "digital-marketing-analyst"] },
  { title: "Dara Denney", url: "https://www.youtube.com/@DaraDenney", description: "Ad creative, paid social strategy and testing ideas.", paths: ["meta-ads-specialist"] },
  { title: "Nick Theriot", url: "https://www.youtube.com/@nicktheriot", description: "Paid advertising for e-commerce brands, including Meta ads.", paths: ["meta-ads-specialist"] },

  // Design
  { title: "Figma (official)", url: "https://www.youtube.com/@Figma", description: "Official Figma tutorials, features and design talks.", paths: ["ui-ux-designer"] },
  { title: "NN/g (Nielsen Norman Group)", url: "https://www.youtube.com/@NNgroup", description: "Research-based UX guidance in short videos.", paths: ["ui-ux-designer"] },
  { title: "AJ&Smart", url: "https://www.youtube.com/@AJSmart", description: "UX design process, workshops and product design.", paths: ["ui-ux-designer"] },
  { title: "Flux Academy", url: "https://www.youtube.com/@FluxAcademy", description: "Web design, layout and visual design skills.", paths: ["ui-ux-designer", "frontend-developer"] },
  { title: "Google Design", url: "https://www.youtube.com/@GoogleDesign", description: "Talks and guides from Google's design teams.", paths: ["ui-ux-designer"] },
];

// Channels for job search skills: interviews, resumes and LinkedIn.
export const CAREER_CHANNELS: YouTubeChannel[] = [
  { title: "Linda Raynier", url: "https://www.youtube.com/@LindaRaynier", description: "Interview answers, resumes and job search strategy.", paths: [] },
  { title: "A Life After Layoff", url: "https://www.youtube.com/@ALifeAfterLayoff", description: "Resumes, interviews and getting hired after a gap.", paths: [] },
  { title: "Jeff Su", url: "https://www.youtube.com/@JeffSu", description: "Career, resume and productivity tips for working professionals.", paths: [] },
  { title: "Alex The Analyst", url: "https://www.youtube.com/@AlexTheAnalyst", description: "Data career advice, portfolios and interview preparation.", paths: [] },
];

/** A YouTube search link for a topic. Always valid; results stay current. */
export function youtubeSearchUrl(topic: string, context?: string) {
  const q = [topic, context, "tutorial"].filter(Boolean).join(" ");
  return `https://www.youtube.com/results?search_query=${encodeURIComponent(q)}`;
}
