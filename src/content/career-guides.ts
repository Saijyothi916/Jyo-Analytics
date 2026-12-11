// Interview, LinkedIn and resume guidance for the AI Learning Hub.
// Prompts are copy-ready; square brackets mark the parts users replace.
import type { AiPromptContent } from "./ai-tools";

export interface GuideSection {
  title: string;
  points: string[];
}

export interface CareerGuide {
  id: "linkedin" | "resume" | "interview";
  title: string;
  intro: string;
  sections: GuideSection[];
}

export const CAREER_GUIDES: CareerGuide[] = [
  {
    id: "interview",
    title: "How to prepare for interviews",
    intro: "Preparation beats nerves. Use these steps with the prompts below to practise with any AI assistant.",
    sections: [
      {
        title: "Before the interview",
        points: [
          "Research the company: products, customers, recent news and the team you would join.",
          "Match your experience to each requirement in the job description.",
          "Prepare 5–6 STAR stories (Situation, Task, Action, Result) that show different skills.",
        ],
      },
      {
        title: "Common questions to practise",
        points: [
          "Tell me about yourself (60–90 seconds: present, past, future).",
          "Why this role and this company?",
          "Tell me about a challenge, a mistake, a conflict and a success.",
          "Explain a project you are proud of, including your exact role.",
          "Role-specific technical questions (see the prompts for your profession).",
        ],
      },
      {
        title: "On the day",
        points: [
          "Test your camera, microphone and internet 15 minutes early for online interviews.",
          "Keep notes with your stories and 3 questions to ask them.",
          "It is fine to pause and think, or to ask for a question to be repeated.",
        ],
      },
      {
        title: "After the interview",
        points: [
          "Send a short thank-you email within 24 hours.",
          "Write down the questions you were asked and how you could improve each answer.",
        ],
      },
    ],
  },
  {
    id: "linkedin",
    title: "How your LinkedIn profile should look",
    intro: "Recruiters search LinkedIn by job title and skills. Make it easy for them to find you and to see what you can do.",
    sections: [
      {
        title: "Photo and banner",
        points: [
          "A clear, friendly, recent photo: face visible, plain background, good light.",
          "A simple banner that shows your field, for example a dashboard, code or design, with your target role.",
        ],
      },
      {
        title: "Headline (up to 220 characters)",
        points: [
          "Start with the role you want, not “Looking for opportunities”.",
          "Add 3–4 key skills and one proof point.",
          "Example: “Data Analyst | SQL · Power BI · Excel · Python | Built a sales dashboard used to track 12 months of revenue”.",
        ],
      },
      {
        title: "About section",
        points: [
          "3 short paragraphs: who you are and the role you want; your strongest skills with examples; what you are learning now and how to contact you.",
          "Write in first person, warmly and confidently. Mention a career break briefly and positively if you had one.",
          "Finish with a list of your top skills so recruiters' keyword searches find you.",
        ],
      },
      {
        title: "Experience and career break",
        points: [
          "For each job: 2–4 bullets about results, not duties (“Reduced report time from 2 days to 2 hours”).",
          "Use LinkedIn's “Career break” entry type for a gap, and list courses, volunteering or projects from that time.",
        ],
      },
      {
        title: "Projects, skills and certificates",
        points: [
          "Add your portfolio projects in Featured, with a link to GitHub, a dashboard or a case study.",
          "Pin your 3 most relevant skills to the top of the Skills section.",
          "Add finished certificates in Licenses & certifications.",
        ],
      },
      {
        title: "Settings and activity",
        points: [
          "Turn on Open to Work (visible to recruiters only, if you prefer) and list your target job titles and locations.",
          "Use a custom profile URL, such as linkedin.com/in/your-name.",
          "Post once a week about what you are learning or building; it shows consistency.",
        ],
      },
    ],
  },
  {
    id: "resume",
    title: "How your resume should be",
    intro: "Most resumes are scanned in seconds, often by software first. Keep it clear, relevant and easy to read.",
    sections: [
      {
        title: "Format",
        points: [
          "1 page (2 at most with 8+ years of experience).",
          "Simple one-column layout, standard fonts, no photos, tables or graphics, so applicant tracking systems (ATS) can read it.",
          "Save as PDF and name it “FirstName-LastName-Role.pdf”.",
        ],
      },
      {
        title: "Order of sections",
        points: [
          "1. Name, target role, phone, email, city, LinkedIn and portfolio links.",
          "2. Summary: 2–3 lines on the role you want, your strongest skills and one achievement.",
          "3. Skills: grouped (e.g. Languages · Tools · Cloud), matched to the job description.",
          "4. Experience (or Projects first if you are changing career or returning from a break).",
          "5. Education and certifications.",
        ],
      },
      {
        title: "Strong bullet points",
        points: [
          "Use the formula: Action verb + what you did + result with a number.",
          "Weak: “Responsible for reports.” Strong: “Automated weekly sales reports in Power BI, saving 6 hours per week.”",
          "3–5 bullets per role, most impressive first.",
        ],
      },
      {
        title: "Career break",
        points: [
          "Add one honest line, e.g. “Career break (2022–2025): family care; completed Google Data Analytics certificate and 3 portfolio projects.”",
          "Put recent projects and learning near the top so your current skills are seen first.",
        ],
      },
      {
        title: "Before you send it",
        points: [
          "Tailor the summary and skills to each job using words from the job description.",
          "Check spelling, dates and links; ask someone else to read it.",
          "Never add skills or results you cannot explain in an interview.",
        ],
      },
    ],
  },
];

export const CAREER_PROMPTS: AiPromptContent[] = [
  // Interview: everyone
  { role: "All Roles", category: "Interview", title: "Answer “Tell me about yourself”", prompt: "Help me answer “Tell me about yourself” for a [target role] interview in 60–90 seconds. Use a present → past → future structure. My background: [summary of experience, education and career break if any]. Recent learning and projects: [list]. Give me a spoken-style answer and 3 tips to deliver it confidently." },
  { role: "All Roles", category: "Interview", title: "Build STAR stories from my experience", prompt: "I am preparing for [target role] interviews. Here are some experiences: [describe 3–5 situations from work, study, volunteering or projects]. Turn each into a STAR answer (Situation, Task, Action, Result) of about 150 words, and tell me which common interview questions each story can answer." },
  { role: "All Roles", category: "Interview", title: "Predict questions from a job description", prompt: "Here is a job description: [paste]. List the 15 interview questions I am most likely to be asked (technical, behavioural and motivation), explain what the interviewer is really checking with each, and give me a short outline answer based on my background: [paste resume or summary]." },
  { role: "All Roles", category: "Interview", title: "Practise one question at a time with feedback", prompt: "Interview me for a [level] [target role] role at [company type]. Ask one question at a time and wait for my answer. After each answer, score it out of 10 for clarity, structure and relevance, show a stronger version, then ask the next question. Mix behavioural and technical questions. Start now." },
  { role: "All Roles", category: "Interview", title: "Handle tricky questions honestly", prompt: "Help me answer these questions honestly and positively for a [target role] interview: “Why is there a gap in your resume?”, “What is your biggest weakness?”, “Why should we hire you?” and “Where do you see yourself in 3 years?”. My situation: [details]. Keep each answer under 45 seconds when spoken." },
  { role: "All Roles", category: "Interview", title: "Research a company before the interview", prompt: "I have an interview at [company] for [role]. Create a one-page research checklist: what to look up about the company, its products, customers, competitors and culture, and 5 smart questions I could ask that show I did my homework. Remind me to verify facts on the company's official website." },
  { role: "All Roles", category: "Interview", title: "Questions to ask the interviewer", prompt: "Suggest 10 thoughtful questions to ask at the end of a [target role] interview, grouped by: the role, the team, success in the first 90 days, and growth. Mark the 3 best ones for a first-round interview." },
  { role: "All Roles", category: "Interview", title: "Walk through my project", prompt: "I want to present my project in an interview: [describe the project, tools used, data or users, and results]. Turn it into a 2-minute explanation covering the problem, my approach, challenges, results and what I would improve. Then ask me 5 follow-up questions an interviewer might ask." },
  { role: "All Roles", category: "Interview", title: "Thank-you email after an interview", prompt: "Write a short, warm thank-you email to [interviewer name] after my [role] interview at [company] today. Mention that we discussed [topic] and that I am excited about [something specific]. Keep it under 120 words." },
  { role: "All Roles", category: "Interview", title: "Prepare for a salary conversation", prompt: "I am being offered a [role] position in [city/country]. Help me prepare for the salary conversation: how to research a fair range from reliable sources, how to answer “What are your salary expectations?”, and a polite script to negotiate. Do not invent salary figures; tell me where to check them." },

  // Interview: by profession
  { role: "Data Analyst", category: "Interview", title: "Data analyst interview practice", prompt: "Act as a data analyst interviewer. Ask me one at a time: 3 SQL questions (joins, GROUP BY, window functions) using a simple orders/customers schema you describe, 2 Excel or Power BI questions, and 1 business case (e.g. “sales dropped 10% last month, how do you investigate?”). Give feedback and a model answer after each." },
  { role: "Data Scientist", category: "Interview", title: "Data scientist interview practice", prompt: "Act as a data science interviewer. Ask me one at a time about statistics (p-values, A/B tests), machine learning (bias–variance, overfitting, metrics for imbalanced data), and one case study where I design a model end to end. Give feedback and a model answer after each." },
  { role: "Data Engineer", category: "Interview", title: "Data engineer interview practice", prompt: "Act as a data engineering interviewer. Ask me one at a time: 2 SQL questions, 1 data modelling question (star schema), 1 pipeline design question (batch vs streaming, idempotency), and 1 question on data quality. Give feedback and a model answer after each." },
  { role: "Java Developer", category: "Interview", title: "Java developer interview practice", prompt: "Act as a Java interviewer. Ask me one at a time about OOP principles, collections (HashMap internals), exceptions, multithreading basics, Spring Boot (dependency injection, REST controllers) and one coding problem. Give feedback and a model answer after each." },
  { role: "Python Developer", category: "Interview", title: "Python developer interview practice", prompt: "Act as a Python interviewer. Ask me one at a time about data structures, list comprehensions, generators, decorators, error handling, testing with pytest and one coding problem. Give feedback and a model answer after each." },
  { role: "Full Stack Developer", category: "Interview", title: "Full stack interview practice", prompt: "Act as a full stack interviewer. Ask me one at a time about HTML/CSS/JavaScript, React state and effects, REST API design, databases, authentication and one small system design question. Give feedback and a model answer after each." },
  { role: "Frontend Developer", category: "Interview", title: "Frontend interview practice", prompt: "Act as a frontend interviewer. Ask me one at a time about the CSS box model and flexbox/grid, JavaScript closures and promises, React rendering and hooks, accessibility and web performance, plus one small UI coding task. Give feedback and a model answer after each." },
  { role: "Backend Developer", category: "Interview", title: "Backend interview practice", prompt: "Act as a backend interviewer. Ask me one at a time about HTTP and REST, database indexing and transactions, caching, authentication and authorisation, and one system design question (e.g. a URL shortener). Give feedback and a model answer after each." },
  { role: "App Developer", category: "Interview", title: "App developer interview practice", prompt: "Act as a mobile app interviewer for [Flutter/React Native/Android]. Ask me one at a time about app lifecycle, state management, navigation, calling APIs with loading/error states, offline storage and app store release. Give feedback and a model answer after each." },
  { role: "AI Engineer", category: "Interview", title: "AI engineer interview practice", prompt: "Act as an AI engineering interviewer. Ask me one at a time about how LLMs work at a high level, prompt design, retrieval-augmented generation, evaluating AI outputs, cost and latency trade-offs, and safety. Include one design question. Give feedback and a model answer after each." },
  { role: "Machine Learning Engineer", category: "Interview", title: "ML engineer interview practice", prompt: "Act as an ML engineering interviewer. Ask me one at a time about training vs inference, feature pipelines, model deployment, monitoring for drift, and one ML system design question. Give feedback and a model answer after each." },
  { role: "Cloud Engineer", category: "Interview", title: "Cloud engineer interview practice", prompt: "Act as a cloud engineering interviewer for [AWS/Azure/GCP]. Ask me one at a time about networking (VPC, subnets), IAM and least privilege, containers and Kubernetes, infrastructure as code, monitoring and one high-availability design question. Give feedback and a model answer after each." },
  { role: "Cybersecurity Analyst", category: "Interview", title: "Cybersecurity interview practice", prompt: "Act as a SOC analyst interviewer. Ask me one at a time about the CIA triad, common attacks (phishing, SQL injection), reading logs and alerts, incident response steps, and one scenario where I triage a suspicious login. Give feedback and a model answer after each." },
  { role: "Business Analyst", category: "Interview", title: "Business analyst interview practice", prompt: "Act as a business analyst interviewer. Ask me one at a time about gathering requirements, writing user stories with acceptance criteria, handling conflicting stakeholders, process mapping, and one case where I improve a business process. Give feedback and a model answer after each." },
  { role: "Digital Marketing Analyst", category: "Interview", title: "Digital marketing interview practice", prompt: "Act as a digital marketing interviewer. Ask me one at a time about SEO basics, Google Analytics metrics, campaign KPIs (CTR, CPC, ROAS), A/B testing, and one case where I improve a campaign that is underperforming. Give feedback and a model answer after each." },
  { role: "SEO Specialist", category: "Interview", title: "SEO specialist interview practice", prompt: "Act as an SEO interviewer. Ask me one at a time about how search engines crawl and index, keyword research and search intent, on-page and technical SEO, Google Search Console and Analytics, and one case where organic traffic dropped 30%. Give feedback and a model answer after each." },
  { role: "Meta Ads Specialist", category: "Interview", title: "Meta Ads specialist interview practice", prompt: "Act as a Meta Ads interviewer. Ask me one at a time about campaign objectives, campaign structure, audience types, creative testing, the Meta Pixel and conversion tracking, key metrics (CPM, CTR, CPA, ROAS), and one case where cost per result doubled. Give feedback and a model answer after each." },
  { role: "UI/UX Designer", category: "Interview", title: "UI/UX designer interview practice", prompt: "Act as a UX design interviewer. Ask me one at a time about my design process, user research methods, accessibility, design systems, and ask me to walk through a portfolio case study: [describe project]. Give feedback and a model answer after each." },

  // LinkedIn
  { role: "All Roles", category: "LinkedIn", title: "Review my LinkedIn profile", prompt: "Review my LinkedIn profile for a [target role] job search. Headline: [paste]. About: [paste]. Experience: [paste]. Skills: [list]. Score each section out of 10, explain what a recruiter would think, and rewrite the weakest two sections. Use keywords from this job description: [paste]." },
  { role: "All Roles", category: "LinkedIn", title: "Turn duties into LinkedIn achievements", prompt: "Rewrite these job duties as 3–4 achievement bullets for my LinkedIn Experience section: [paste duties]. Use the format: action verb + what I did + result. Where I have not given a number, ask me for it instead of inventing one." },
  { role: "All Roles", category: "LinkedIn", title: "Message to a recruiter or hiring manager", prompt: "Write a short LinkedIn connection message (under 300 characters) and a follow-up message (under 120 words) to [recruiter/hiring manager] at [company] about the [role] opening. Mention [one specific reason I fit]. Keep it polite and not pushy." },
  { role: "All Roles", category: "LinkedIn", title: "LinkedIn post about my learning", prompt: "Write a LinkedIn post about what I learned this week while becoming a [target role]: [what I learned or built]. Keep it under 150 words, honest and encouraging, with one lesson for others and 3 relevant hashtags." },

  // Resume
  { role: "All Roles", category: "Resume", title: "Rewrite resume bullets with impact", prompt: "Rewrite these resume bullets for a [target role] using: action verb + task + measurable result. Bullets: [paste]. Keep each under 25 words. If a result has no number, suggest what I could measure and ask me rather than inventing figures." },
  { role: "All Roles", category: "Resume", title: "ATS check against a job description", prompt: "Compare my resume with this job description. Resume: [paste]. Job description: [paste]. List the important keywords and skills I am missing, sections that an applicant tracking system might not read well, and the top 5 changes to make. Only suggest skills I actually have: [list my real skills]." },
  { role: "All Roles", category: "Resume", title: "Write a resume summary", prompt: "Write 3 options for a 2–3 line resume summary for a [target role]. My experience: [years and areas]. Top skills: [skills]. Best achievement: [achievement]. Career break: [details or 'none']. Confident and specific, no clichés like “hard-working team player”." },
  { role: "All Roles", category: "Resume", title: "Add projects to my resume", prompt: "Turn these portfolio projects into a resume Projects section: [describe each project, tools and outcome]. For each, give a one-line title with tools used and 2 bullets showing what I built and the result. Order them by relevance to a [target role] job." },
  { role: "All Roles", category: "Resume", title: "Write a cover letter", prompt: "Write a cover letter of about 250 words for the [role] position at [company]. Job description: [paste]. My resume: [paste]. Connect my 3 strongest matching experiences to their needs, mention why I want this company specifically, and keep a warm, confident tone." },
];
