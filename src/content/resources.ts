// Curated learning resources: official documentation and long-standing free
// learning sites. `paths` lists career path slugs the resource supports;
// an empty list means "useful for everyone".

export interface ResourceContent {
  title: string;
  url: string;
  type: "course" | "docs" | "video" | "article" | "practice" | "community";
  isFree: boolean;
  description: string;
  paths: string[];
}

export const RESOURCES: ResourceContent[] = [
  { title: "Git documentation", url: "https://git-scm.com/doc", type: "docs", isFree: true, description: "Official Git reference and the free Pro Git book.", paths: [] },
  { title: "GitHub Skills", url: "https://skills.github.com/", type: "course", isFree: true, description: "Short interactive courses for Git and GitHub workflows.", paths: [] },
  { title: "freeCodeCamp", url: "https://www.freecodecamp.org/learn", type: "course", isFree: true, description: "Free interactive curriculum covering web development, Python and data.", paths: ["full-stack-developer", "frontend-developer", "python-developer", "data-analyst"] },
  { title: "Kaggle Learn", url: "https://www.kaggle.com/learn", type: "course", isFree: true, description: "Short hands-on courses in Python, pandas, SQL and machine learning.", paths: ["data-analyst", "data-scientist", "machine-learning-engineer"] },
  { title: "PostgreSQL documentation", url: "https://www.postgresql.org/docs/", type: "docs", isFree: true, description: "Official PostgreSQL manual including a SQL tutorial.", paths: ["data-analyst", "data-engineer", "backend-developer", "data-scientist"] },
  { title: "Python tutorial", url: "https://docs.python.org/3/tutorial/", type: "docs", isFree: true, description: "The official Python tutorial from python.org.", paths: ["python-developer", "data-scientist", "data-analyst", "data-engineer", "ai-engineer", "machine-learning-engineer"] },
  { title: "pandas getting started", url: "https://pandas.pydata.org/docs/getting_started/index.html", type: "docs", isFree: true, description: "Official introduction to pandas for data analysis.", paths: ["data-analyst", "data-scientist", "data-engineer"] },
  { title: "Power BI training on Microsoft Learn", url: "https://learn.microsoft.com/en-us/training/powerplatform/power-bi", type: "course", isFree: true, description: "Microsoft's learning paths for Power BI.", paths: ["data-analyst", "business-analyst", "digital-marketing-analyst", "meta-ads-specialist"] },
  { title: "scikit-learn user guide", url: "https://scikit-learn.org/stable/user_guide.html", type: "docs", isFree: true, description: "Official guide to classical machine learning with scikit-learn.", paths: ["data-scientist", "machine-learning-engineer"] },
  { title: "PyTorch tutorials", url: "https://pytorch.org/tutorials/", type: "docs", isFree: true, description: "Official PyTorch tutorials from basics to advanced topics.", paths: ["machine-learning-engineer", "data-scientist", "ai-engineer"] },
  { title: "Hugging Face Learn", url: "https://huggingface.co/learn", type: "course", isFree: true, description: "Free courses on NLP, LLMs, agents and more.", paths: ["ai-engineer", "machine-learning-engineer", "data-scientist"] },
  { title: "dbt documentation", url: "https://docs.getdbt.com/", type: "docs", isFree: true, description: "Official docs for transforming data with dbt.", paths: ["data-engineer"] },
  { title: "Apache Airflow documentation", url: "https://airflow.apache.org/docs/", type: "docs", isFree: true, description: "Official docs for orchestrating pipelines with Airflow.", paths: ["data-engineer"] },
  { title: "Dev.java learning", url: "https://dev.java/learn/", type: "docs", isFree: true, description: "Official Java learning resources from the Java team.", paths: ["java-developer"] },
  { title: "Spring guides", url: "https://spring.io/guides", type: "docs", isFree: true, description: "Official step-by-step Spring and Spring Boot guides.", paths: ["java-developer", "backend-developer"] },
  { title: "MDN Web Docs", url: "https://developer.mozilla.org/", type: "docs", isFree: true, description: "The reference for HTML, CSS and JavaScript.", paths: ["frontend-developer", "full-stack-developer", "backend-developer"] },
  { title: "web.dev Learn", url: "https://web.dev/learn", type: "course", isFree: true, description: "Courses on CSS, accessibility, performance and more.", paths: ["frontend-developer", "full-stack-developer", "seo-specialist"] },
  { title: "React documentation", url: "https://react.dev/learn", type: "docs", isFree: true, description: "Official React docs with interactive examples.", paths: ["frontend-developer", "full-stack-developer", "app-developer"] },
  { title: "TypeScript handbook", url: "https://www.typescriptlang.org/docs/handbook/intro.html", type: "docs", isFree: true, description: "Official TypeScript handbook.", paths: ["frontend-developer", "full-stack-developer", "backend-developer"] },
  { title: "Next.js documentation", url: "https://nextjs.org/docs", type: "docs", isFree: true, description: "Official Next.js docs for full stack React apps.", paths: ["full-stack-developer", "frontend-developer"] },
  { title: "Flutter documentation", url: "https://docs.flutter.dev/", type: "docs", isFree: true, description: "Official docs for building cross-platform apps with Flutter.", paths: ["app-developer"] },
  { title: "React Native documentation", url: "https://reactnative.dev/docs/getting-started", type: "docs", isFree: true, description: "Official React Native docs.", paths: ["app-developer"] },
  { title: "Android Developers courses", url: "https://developer.android.com/courses", type: "course", isFree: true, description: "Official Android training courses.", paths: ["app-developer"] },
  { title: "Docker getting started", url: "https://docs.docker.com/get-started/", type: "docs", isFree: true, description: "Official Docker introduction.", paths: ["cloud-engineer", "backend-developer", "data-engineer", "machine-learning-engineer"] },
  { title: "Kubernetes documentation", url: "https://kubernetes.io/docs/home/", type: "docs", isFree: true, description: "Official Kubernetes docs and tutorials.", paths: ["cloud-engineer"] },
  { title: "Terraform tutorials", url: "https://developer.hashicorp.com/terraform/tutorials", type: "course", isFree: true, description: "Official HashiCorp tutorials for infrastructure as code.", paths: ["cloud-engineer"] },
  { title: "Azure training on Microsoft Learn", url: "https://learn.microsoft.com/en-us/training/azure/", type: "course", isFree: true, description: "Microsoft's Azure learning paths.", paths: ["cloud-engineer"] },
  { title: "OWASP Top 10", url: "https://owasp.org/www-project-top-ten/", type: "docs", isFree: true, description: "The most critical web application security risks.", paths: ["cybersecurity-analyst", "backend-developer", "full-stack-developer"] },
  { title: "MITRE ATT&CK", url: "https://attack.mitre.org/", type: "docs", isFree: true, description: "Knowledge base of adversary tactics and techniques.", paths: ["cybersecurity-analyst"] },
  { title: "SEO Starter Guide", url: "https://developers.google.com/search/docs/fundamentals/seo-starter-guide", type: "docs", isFree: true, description: "Google Search Central's guide to SEO basics.", paths: ["digital-marketing-analyst", "seo-specialist"] },
  { title: "Google Analytics Help", url: "https://support.google.com/analytics", type: "docs", isFree: true, description: "Official help centre for Google Analytics.", paths: ["digital-marketing-analyst", "seo-specialist", "meta-ads-specialist"] },
  { title: "WCAG 2.2 quick reference", url: "https://www.w3.org/WAI/WCAG22/quickref/", type: "docs", isFree: true, description: "How to meet the Web Content Accessibility Guidelines.", paths: ["ui-ux-designer", "frontend-developer"] },
  { title: "Figma Help Center", url: "https://help.figma.com/", type: "docs", isFree: true, description: "Official Figma guides and tutorials.", paths: ["ui-ux-designer"] },
  { title: "Claude documentation", url: "https://docs.claude.com/", type: "docs", isFree: true, description: "Anthropic's developer documentation for building with Claude.", paths: ["ai-engineer"] },
  { title: "OpenAI platform documentation", url: "https://platform.openai.com/docs", type: "docs", isFree: true, description: "OpenAI's developer documentation.", paths: ["ai-engineer"] },
];
