// Career path templates and their 7-phase roadmaps.
// Each topic is "Title | short description | estimated hours".

export const PHASES = [
  { n: 1, name: "Foundation", blurb: "The base knowledge everything else rests on." },
  { n: 2, name: "Core Skills", blurb: "The day-to-day skills employers expect." },
  { n: 3, name: "Practical Application", blurb: "Use the skills on realistic exercises." },
  { n: 4, name: "Advanced Skills", blurb: "Depth that sets you apart." },
  { n: 5, name: "Projects and Portfolio", blurb: "Proof of skill you can show." },
  { n: 6, name: "Interview Preparation", blurb: "Practise explaining and demonstrating your skills." },
  { n: 7, name: "Job Readiness", blurb: "Package yourself and start applying." },
] as const;

export interface CareerPathContent {
  slug: string;
  name: string;
  icon: string;
  summary: string;
  intro: string;
  foundations: string[];
  tools: string[];
  projects: string[];
  phases: [string[], string[], string[], string[], string[], string[], string[]];
}

// Shared phase-7 topics, specialised per path via the role name.
const readiness = (role: string): string[] => [
  `Tailor your resume for ${role} roles | Lead with skills and projects; explain any career break briefly and positively. | 4`,
  `Optimise LinkedIn and portfolio links | Headline, About section, featured projects and a clear "open to work" target. | 3`,
  `Build a weekly application routine | Shortlist roles, apply with tailored notes, track follow-ups in the Job Application Tracker. | 3`,
];

export const CAREER_PATHS: CareerPathContent[] = [
  {
    slug: "data-analyst",
    name: "Data Analyst",
    icon: "bar-chart-3",
    summary: "Turn raw data into clear answers using SQL, spreadsheets, BI dashboards and Python.",
    intro:
      "Data analysts help teams make decisions by cleaning data, finding patterns, and communicating results through dashboards and short reports. It is a popular comeback path because it rewards structured thinking and business sense, both of which many returners already have.",
    foundations: ["Spreadsheet basics", "Descriptive statistics", "Business questions and KPIs", "Data types and tables"],
    tools: ["Excel / Google Sheets", "SQL (PostgreSQL or MySQL)", "Power BI or Tableau", "Python with pandas", "Git and GitHub"],
    projects: ["Sales performance dashboard", "Customer churn analysis", "HR attrition report", "Public dataset exploratory analysis"],
    phases: [
      [
        "Spreadsheet fundamentals | Formulas, references, sorting, filtering and data validation. | 8",
        "Descriptive statistics | Mean, median, spread, distributions and outliers. | 6",
        "Thinking in business metrics | KPIs, funnels, cohorts and asking a sharp question. | 4",
      ],
      [
        "SQL querying | SELECT, WHERE, GROUP BY, JOINs and ordering results. | 15",
        "Pivot tables and lookups | Summaries, XLOOKUP/VLOOKUP and conditional aggregation. | 6",
        "Data cleaning | Handling missing values, duplicates, types and inconsistent text. | 8",
      ],
      [
        "Build a BI dashboard | Model data in Power BI or Tableau and design a one-page dashboard. | 12",
        "Analyse a public dataset end to end | Question, clean, analyse and summarise findings. | 10",
        "Write a short insight report | One page: context, findings, recommendation, next steps. | 4",
      ],
      [
        "Advanced SQL | CTEs, window functions, subqueries and query performance basics. | 12",
        "Python for analysis | pandas, groupby, merging and charts with matplotlib/seaborn. | 15",
        "DAX and data modelling | Star schemas, relationships and core DAX measures. | 10",
      ],
      [
        "Portfolio project: sales dashboard | Publish a dashboard with a written walkthrough. | 12",
        "Portfolio project: SQL case study | Solve 8–10 business questions with documented queries. | 10",
        "Publish projects on GitHub | README with problem, approach, results and screenshots. | 4",
      ],
      [
        "Practise SQL interview questions | Timed practice on joins, aggregations and window functions. | 10",
        "Case-study walkthroughs | Explain how you would investigate a metric that dropped. | 6",
        "Behavioural stories (STAR) | Prepare 6 stories, including how you handled your career break. | 4",
      ],
      readiness("data analyst"),
    ],
  },
  {
    slug: "data-scientist",
    name: "Data Scientist",
    icon: "flask-conical",
    summary: "Use statistics and machine learning to predict, explain and experiment.",
    intro:
      "Data scientists combine statistics, programming and domain knowledge to build models and run experiments. The path is longer than analytics, so steady weekly progress matters more than speed.",
    foundations: ["Python programming", "Probability and statistics", "Linear algebra basics", "SQL"],
    tools: ["Python, NumPy, pandas", "scikit-learn", "Jupyter notebooks", "SQL", "Git and GitHub"],
    projects: ["Customer churn prediction", "Price prediction with regression", "A/B test analysis", "Text classification"],
    phases: [
      [
        "Python fundamentals | Data types, functions, loops, comprehensions and modules. | 15",
        "Probability and statistics | Distributions, sampling, confidence intervals and hypothesis tests. | 15",
        "Linear algebra and calculus refresher | Vectors, matrices and gradients at an intuitive level. | 8",
      ],
      [
        "Data wrangling with pandas | Cleaning, reshaping, joining and feature preparation. | 12",
        "Exploratory data analysis | Visualise distributions, relationships and data quality issues. | 8",
        "SQL for data science | Extract and aggregate data for modelling. | 8",
      ],
      [
        "Supervised learning with scikit-learn | Regression, classification, train/test splits and pipelines. | 15",
        "Model evaluation | Cross-validation, precision/recall, ROC-AUC and error analysis. | 8",
        "Feature engineering | Encoding, scaling, interaction features and leakage avoidance. | 8",
      ],
      [
        "Unsupervised learning | Clustering and dimensionality reduction. | 8",
        "Experimentation and A/B testing | Design, power, and interpreting results honestly. | 8",
        "Intro to deep learning | Neural network basics with a modern framework. | 12",
      ],
      [
        "Portfolio project: prediction model | End-to-end notebook with a clear business framing. | 15",
        "Portfolio project: experiment analysis | Analyse an A/B test and present a recommendation. | 8",
        "Share a model demo | Simple web demo or well-documented repository. | 6",
      ],
      [
        "Statistics interview practice | Explain p-values, bias/variance and common pitfalls. | 6",
        "ML system and case questions | Walk through framing, data, model and evaluation. | 6",
        "Coding practice in Python and SQL | Timed problems on data manipulation. | 8",
      ],
      readiness("data scientist"),
    ],
  },
  {
    slug: "data-engineer",
    name: "Data Engineer",
    icon: "database",
    summary: "Build reliable pipelines that move and model data at scale.",
    intro:
      "Data engineers design the pipelines and warehouses that analysts and scientists depend on. Strong SQL, Python and an understanding of data modelling are the core of the role.",
    foundations: ["SQL", "Python", "Linux command line", "Relational database concepts"],
    tools: ["PostgreSQL", "Python", "Apache Airflow", "dbt", "A cloud data warehouse", "Docker"],
    projects: ["Batch ETL pipeline", "Warehouse with dimensional model", "Orchestrated daily pipeline", "Streaming demo"],
    phases: [
      [
        "SQL and relational modelling | Normalisation, keys, constraints and indexes. | 12",
        "Python for data processing | Files, APIs, error handling and virtual environments. | 12",
        "Linux and shell basics | Navigation, permissions, pipes and scripting. | 6",
      ],
      [
        "ETL and ELT patterns | Extraction, transformation, loading and idempotency. | 8",
        "Dimensional modelling | Facts, dimensions, slowly changing dimensions. | 8",
        "Version control with Git | Branches, pull requests and code review etiquette. | 4",
      ],
      [
        "Build a batch pipeline | Pull from an API, transform, and load into PostgreSQL. | 12",
        "Transform with dbt | Models, tests, documentation and lineage. | 10",
        "Containerise with Docker | Package a pipeline so it runs anywhere. | 6",
      ],
      [
        "Orchestration with Airflow | DAGs, scheduling, retries and monitoring. | 10",
        "Cloud data warehouses | Storage, compute, partitioning and cost awareness. | 10",
        "Streaming fundamentals | Events, topics, consumers and when streaming is worth it. | 8",
      ],
      [
        "Portfolio project: end-to-end pipeline | Ingest, model, test and schedule a dataset. | 15",
        "Data quality checks | Add tests and alerting to your pipeline. | 6",
        "Document architecture | Diagram and README explaining design choices. | 4",
      ],
      [
        "SQL and modelling interviews | Design a schema for a business scenario. | 8",
        "Pipeline design questions | Discuss failures, backfills and scaling trade-offs. | 6",
        "Python coding practice | Data-structure and file-processing exercises. | 8",
      ],
      readiness("data engineer"),
    ],
  },
  {
    slug: "java-developer",
    name: "Java Developer",
    icon: "coffee",
    summary: "Build robust backend services with Java and Spring Boot.",
    intro:
      "Java remains widely used for enterprise and backend systems. The path focuses on solid object-oriented foundations, then Spring Boot services, testing and databases.",
    foundations: ["Programming basics", "Object-oriented design", "Data structures", "Git"],
    tools: ["JDK and an IDE (IntelliJ IDEA)", "Maven or Gradle", "Spring Boot", "JUnit", "PostgreSQL", "Docker"],
    projects: ["REST API for a library system", "Expense tracker service", "Authentication service", "Microservice demo"],
    phases: [
      [
        "Java syntax and tooling | Types, control flow, methods and running programs. | 10",
        "Object-oriented programming | Classes, interfaces, inheritance and composition. | 10",
        "Collections and generics | Lists, maps, sets and choosing the right structure. | 8",
      ],
      [
        "Exceptions and I/O | Checked vs unchecked exceptions and file handling. | 6",
        "Streams and lambdas | Functional style for data processing. | 6",
        "Build tools | Maven or Gradle projects, dependencies and builds. | 4",
      ],
      [
        "Spring Boot REST APIs | Controllers, services, repositories and validation. | 15",
        "Databases with JPA | Entities, relationships and queries. | 10",
        "Unit testing with JUnit | Test structure, mocking and coverage. | 8",
      ],
      [
        "Security with Spring Security | Authentication, authorisation and JWTs. | 10",
        "Concurrency basics | Threads, executors and common pitfalls. | 8",
        "Microservices and Docker | Service boundaries, containers and configuration. | 10",
      ],
      [
        "Portfolio project: REST API | Documented API with tests and a database. | 15",
        "Deploy a service | Containerise and deploy to a cloud platform. | 6",
        "Write clean README and API docs | Setup steps, endpoints and design notes. | 3",
      ],
      [
        "Core Java interview questions | OOP, collections, memory and exceptions. | 8",
        "Data structures and algorithms practice | Arrays, strings, hash maps and trees. | 15",
        "Spring and system design basics | Explain layers, transactions and scaling. | 6",
      ],
      readiness("Java developer"),
    ],
  },
  {
    slug: "python-developer",
    name: "Python Developer",
    icon: "code-2",
    summary: "Write clean Python for web backends, automation and data tooling.",
    intro:
      "Python developers build web services, automation scripts and internal tools. Python is beginner friendly, which makes it a good first language for career switchers.",
    foundations: ["Programming basics", "Problem decomposition", "Command line", "Git"],
    tools: ["Python 3", "pip / virtual environments", "FastAPI or Django", "pytest", "PostgreSQL", "Docker"],
    projects: ["Automation script toolkit", "REST API with FastAPI", "Web scraper with scheduling", "CLI application"],
    phases: [
      [
        "Python syntax and data types | Variables, strings, lists, dictionaries and loops. | 10",
        "Functions and modules | Parameters, return values, imports and packages. | 6",
        "Command line and Git | Running scripts and versioning your work. | 4",
      ],
      [
        "Object-oriented Python | Classes, dataclasses and composition. | 8",
        "Files, errors and logging | Reading and writing data robustly. | 6",
        "Virtual environments and packaging | Dependencies and reproducible setups. | 3",
      ],
      [
        "Automate a real task | Rename files, process spreadsheets or send reports. | 8",
        "Work with APIs | HTTP requests, JSON and authentication. | 6",
        "Testing with pytest | Fixtures, parametrised tests and test-driven habits. | 8",
      ],
      [
        "Web APIs with FastAPI or Django | Routing, validation, databases and auth. | 15",
        "Async Python | async/await and when it helps. | 6",
        "Databases and ORMs | SQL, migrations and query patterns. | 8",
      ],
      [
        "Portfolio project: web API | Tested API with documentation and deployment. | 15",
        "Portfolio project: automation tool | Solve a real problem and describe the time saved. | 8",
        "Code quality | Type hints, linting and formatting in your repositories. | 3",
      ],
      [
        "Python interview questions | Data model, generators, decorators and scoping. | 6",
        "Coding practice | Common algorithm problems in Python. | 15",
        "Explain your projects | Walk through design choices and trade-offs. | 3",
      ],
      readiness("Python developer"),
    ],
  },
  {
    slug: "full-stack-developer",
    name: "Full Stack Developer",
    icon: "layers",
    summary: "Build complete web apps, from interface to database.",
    intro:
      "Full stack developers work across the frontend, backend and database. Focus on one modern stack deeply rather than many shallowly.",
    foundations: ["HTML and CSS", "JavaScript", "HTTP and the web", "Git"],
    tools: ["TypeScript", "React and Next.js", "Node.js", "PostgreSQL", "Tailwind CSS", "Vercel or similar hosting"],
    projects: ["Task manager with auth", "E-commerce storefront", "Booking app", "Real-time chat"],
    phases: [
      [
        "HTML and semantic markup | Structure, forms and accessibility basics. | 6",
        "CSS layout | Flexbox, grid and responsive design. | 8",
        "JavaScript fundamentals | Variables, functions, arrays, objects and the DOM. | 15",
      ],
      [
        "TypeScript | Types, interfaces and safer refactoring. | 8",
        "React | Components, props, state, effects and forms. | 15",
        "Node.js and APIs | Building REST endpoints and handling errors. | 10",
      ],
      [
        "Databases and SQL | Schema design, queries and migrations. | 10",
        "Authentication | Sessions, tokens, password resets and protected routes. | 8",
        "Build a CRUD app | Create, read, update and delete with validation. | 12",
      ],
      [
        "Next.js full stack patterns | Server rendering, server actions and data fetching. | 12",
        "Testing | Unit, integration and end-to-end tests. | 8",
        "Performance and security | Caching, images, input validation and secrets. | 6",
      ],
      [
        "Portfolio project: full stack app | Auth, database, deployment and a polished UI. | 20",
        "Deploy and monitor | Hosting, environment variables and error logging. | 4",
        "Case-study write-up | Problem, architecture, challenges and results. | 3",
      ],
      [
        "JavaScript and React interview questions | Closures, async, rendering and hooks. | 8",
        "System design basics | Explain how your app scales and stores data. | 6",
        "Live coding practice | Build small features under time pressure. | 8",
      ],
      readiness("full stack developer"),
    ],
  },
  {
    slug: "frontend-developer",
    name: "Frontend Developer",
    icon: "monitor-smartphone",
    summary: "Craft accessible, responsive interfaces people enjoy using.",
    intro:
      "Frontend developers turn designs into fast, accessible user interfaces. Attention to detail and empathy for users matter as much as code.",
    foundations: ["HTML", "CSS", "JavaScript", "Design basics"],
    tools: ["React", "TypeScript", "Tailwind CSS", "Figma (reading designs)", "Browser DevTools", "Playwright or Testing Library"],
    projects: ["Responsive portfolio site", "Dashboard UI", "Accessible form wizard", "Component library"],
    phases: [
      [
        "Semantic HTML | Landmarks, headings, forms and accessible structure. | 6",
        "Modern CSS | Flexbox, grid, custom properties and responsive units. | 10",
        "JavaScript and the DOM | Events, fetch and manipulating the page. | 12",
      ],
      [
        "React fundamentals | Components, state, effects and lists. | 15",
        "TypeScript for UI | Typing props, events and API responses. | 6",
        "Styling systems | Tailwind CSS or CSS modules and design tokens. | 6",
      ],
      [
        "Implement a design from Figma | Spacing, typography and pixel care. | 10",
        "Forms and validation | Accessible errors, loading and success states. | 6",
        "Fetching and caching data | Loading skeletons, errors and empty states. | 6",
      ],
      [
        "Accessibility in depth | Keyboard navigation, ARIA and contrast. | 8",
        "Performance | Core Web Vitals, images and code splitting. | 6",
        "Testing UI | Component and end-to-end tests. | 8",
      ],
      [
        "Portfolio project: dashboard UI | Responsive, accessible and well tested. | 15",
        "Portfolio site | Present your projects with case studies. | 8",
        "Contribute a UI fix to open source | Learn real-world review workflows. | 6",
      ],
      [
        "Frontend interview questions | Browser rendering, CSS specificity and React. | 8",
        "UI coding challenges | Build a component live with accessibility in mind. | 8",
        "Explain design decisions | Communicate trade-offs with designers. | 3",
      ],
      readiness("frontend developer"),
    ],
  },
  {
    slug: "backend-developer",
    name: "Backend Developer",
    icon: "server",
    summary: "Design APIs, databases and services that stay reliable.",
    intro:
      "Backend developers build the services, APIs and data storage behind applications. Clear thinking about data, failure and security is central to the role.",
    foundations: ["One programming language well", "HTTP", "SQL", "Git"],
    tools: ["Node.js, Python, Java or Go", "PostgreSQL", "Redis", "Docker", "API testing tools"],
    projects: ["REST API with auth", "Job queue service", "Rate-limited public API", "Event-driven notification service"],
    phases: [
      [
        "Programming fundamentals in your chosen language | Syntax, data structures and modules. | 15",
        "How the web works | HTTP methods, status codes, headers and cookies. | 4",
        "SQL basics | Queries, joins and constraints. | 8",
      ],
      [
        "Designing REST APIs | Resources, versioning, pagination and errors. | 8",
        "Authentication and authorisation | Sessions, JWTs, roles and permissions. | 8",
        "Database design | Normalisation, indexes and migrations. | 8",
      ],
      [
        "Build an API with tests | Validation, error handling and integration tests. | 15",
        "Caching with Redis | Cache patterns and invalidation. | 5",
        "Background jobs | Queues, retries and idempotency. | 6",
      ],
      [
        "Security practices | OWASP Top 10, input validation and secrets management. | 6",
        "Observability | Logging, metrics and tracing. | 5",
        "Scalability | Horizontal scaling, connection pools and load balancing. | 6",
      ],
      [
        "Portfolio project: production-style API | Auth, tests, docs, Docker and deployment. | 20",
        "API documentation | OpenAPI spec and example requests. | 3",
        "Load test and document results | Measure and explain bottlenecks. | 4",
      ],
      [
        "Backend interview questions | Databases, concurrency and HTTP. | 8",
        "System design practice | Design a URL shortener or notification system. | 8",
        "Coding practice | Algorithms commonly asked for backend roles. | 12",
      ],
      readiness("backend developer"),
    ],
  },
  {
    slug: "app-developer",
    name: "App Developer",
    icon: "smartphone",
    summary: "Build mobile apps for Android and iOS.",
    intro:
      "App developers create mobile experiences. Cross-platform frameworks let you reach both Android and iOS with one codebase, which suits focused learners.",
    foundations: ["Programming basics", "UI fundamentals", "APIs and JSON", "Git"],
    tools: ["Flutter (Dart) or React Native", "Android Studio / Xcode", "Firebase or Supabase", "Figma (reading designs)"],
    projects: ["Habit tracker app", "Recipe browser using an API", "Expense app with offline storage", "Chat app"],
    phases: [
      [
        "Choose a stack and learn the language | Dart for Flutter or JavaScript/TypeScript for React Native. | 12",
        "Mobile UI basics | Layouts, navigation patterns and touch targets. | 6",
        "Set up emulators and devices | Run and debug apps locally. | 3",
      ],
      [
        "Widgets / components and state | Build screens and manage state. | 12",
        "Navigation | Stacks, tabs and deep links. | 5",
        "Networking | Fetch data from APIs and handle errors. | 6",
      ],
      [
        "Local storage and offline support | Persist data on device. | 6",
        "Authentication with a backend service | Sign up, login and secure storage. | 6",
        "Build a complete small app | Three to five screens with real data. | 15",
      ],
      [
        "Device features | Camera, notifications and permissions. | 6",
        "Testing mobile apps | Unit, widget and integration tests. | 6",
        "Performance and accessibility | Smooth lists, image handling and screen readers. | 5",
      ],
      [
        "Portfolio project: polished app | Store-ready quality with screenshots. | 20",
        "Publish or prepare for publishing | Store listing, icons and privacy notes. | 5",
        "Demo video | Short screen recording walkthrough. | 2",
      ],
      [
        "Mobile interview questions | Lifecycle, state management and performance. | 6",
        "Live coding a screen | Build UI from a description. | 6",
        "Discuss app architecture | Explain data flow in your project. | 3",
      ],
      readiness("app developer"),
    ],
  },
  {
    slug: "ai-engineer",
    name: "AI Engineer",
    icon: "sparkles",
    summary: "Build products on top of large language models and AI APIs.",
    intro:
      "AI engineers integrate language models into real applications: prompts, retrieval, tool use, evaluation and safety. Strong software fundamentals are still the foundation.",
    foundations: ["Python or TypeScript", "APIs and JSON", "Basic ML concepts", "Git"],
    tools: ["An LLM provider API", "Python or TypeScript SDKs", "A vector database", "Evaluation tooling", "Docker"],
    projects: ["Document Q&A with retrieval", "Support assistant with tool calling", "Evaluation harness for prompts", "Meeting-notes summariser"],
    phases: [
      [
        "Programming in Python or TypeScript | Solid fundamentals and async code. | 12",
        "How language models work (intuition) | Tokens, context windows and sampling. | 4",
        "Calling an LLM API | Authentication, requests, streaming and errors. | 4",
      ],
      [
        "Prompt design | Clear instructions, examples and structured output. | 6",
        "Embeddings and retrieval | Chunking, vector search and grounding answers. | 8",
        "Tool use / function calling | Let a model call your functions safely. | 6",
      ],
      [
        "Build a retrieval app | Q&A over your own documents with citations. | 12",
        "Evaluate outputs | Test sets, graders and regression tracking. | 6",
        "Handle cost and latency | Caching, batching and model selection. | 4",
      ],
      [
        "Agents and workflows | Multi-step reasoning with guardrails. | 8",
        "Safety and privacy | Prompt injection, PII handling and human review. | 5",
        "Fine-tuning concepts | When it helps compared with prompting and retrieval. | 4",
      ],
      [
        "Portfolio project: AI assistant | Deployed app with evaluation results. | 20",
        "Write an evaluation report | Metrics, failure cases and improvements. | 4",
        "Demo and documentation | Architecture diagram and short video. | 3",
      ],
      [
        "AI engineering interview topics | Retrieval, evaluation, latency and safety. | 6",
        "System design for LLM apps | Design a support bot or search assistant. | 6",
        "Coding practice | API integration and data processing tasks. | 8",
      ],
      readiness("AI engineer"),
    ],
  },
  {
    slug: "machine-learning-engineer",
    name: "Machine Learning Engineer",
    icon: "brain-circuit",
    summary: "Train, deploy and maintain machine learning models in production.",
    intro:
      "Machine learning engineers bridge data science and software engineering: they make models reliable, reproducible and fast in production.",
    foundations: ["Python", "Statistics", "Linear algebra", "Software engineering basics"],
    tools: ["scikit-learn", "PyTorch", "MLflow or similar", "Docker", "A cloud ML platform"],
    projects: ["Model served behind an API", "Training pipeline with tracking", "Image classifier", "Model monitoring dashboard"],
    phases: [
      [
        "Python and NumPy | Arrays, vectorisation and clean code. | 10",
        "Statistics and probability | Distributions, estimation and testing. | 10",
        "Linear algebra for ML | Vectors, matrices and gradients. | 8",
      ],
      [
        "Classical machine learning | Regression, trees, ensembles and evaluation. | 15",
        "Deep learning with PyTorch | Tensors, training loops and optimisers. | 15",
        "Data pipelines for ML | Feature preparation and dataset versioning. | 6",
      ],
      [
        "Train and evaluate a model end to end | From raw data to tuned model. | 12",
        "Experiment tracking | Log parameters, metrics and artefacts. | 4",
        "Serve a model via an API | Wrap inference in a web service. | 6",
      ],
      [
        "MLOps | CI/CD for models, reproducibility and containers. | 10",
        "Monitoring and drift | Track performance and data changes in production. | 5",
        "Optimisation | Batching, quantisation and hardware awareness. | 6",
      ],
      [
        "Portfolio project: deployed model | Training pipeline, API and monitoring. | 20",
        "Model card | Document data, limitations and intended use. | 3",
        "Technical blog post | Explain one hard problem you solved. | 4",
      ],
      [
        "ML fundamentals interview | Bias/variance, regularisation and metrics. | 8",
        "ML system design | Design a recommendation or fraud system. | 8",
        "Coding practice | Python algorithms and data manipulation. | 10",
      ],
      readiness("machine learning engineer"),
    ],
  },
  {
    slug: "cloud-engineer",
    name: "Cloud Engineer",
    icon: "cloud",
    summary: "Run reliable infrastructure on AWS, Azure or Google Cloud.",
    intro:
      "Cloud engineers design, automate and operate infrastructure. Pick one major cloud provider first; the concepts transfer to others.",
    foundations: ["Linux", "Networking basics", "Scripting", "Security fundamentals"],
    tools: ["One cloud provider (AWS, Azure or Google Cloud)", "Terraform", "Docker", "Kubernetes basics", "CI/CD pipelines"],
    projects: ["Static site with CDN", "Three-tier app with IaC", "CI/CD pipeline", "Monitoring and alerting setup"],
    phases: [
      [
        "Linux administration | Files, processes, users, permissions and services. | 10",
        "Networking fundamentals | IP, DNS, subnets, ports and load balancing. | 8",
        "Scripting with Bash or Python | Automate routine tasks. | 6",
      ],
      [
        "Core cloud services | Compute, storage, networking and identity. | 15",
        "Identity and access management | Least privilege and roles. | 5",
        "Cloud cost basics | Pricing models and budgets. | 3",
      ],
      [
        "Deploy a web application | Virtual machines or managed services. | 8",
        "Infrastructure as code with Terraform | Modules, state and plans. | 10",
        "Containers with Docker | Images, registries and compose. | 6",
      ],
      [
        "Kubernetes fundamentals | Pods, deployments, services and ingress. | 12",
        "CI/CD | Automated build, test and deploy pipelines. | 6",
        "Observability and incident response | Logs, metrics, alerts and runbooks. | 6",
      ],
      [
        "Portfolio project: infrastructure as code | Reproducible environment in a public repo. | 15",
        "Architecture diagram and cost estimate | Document design trade-offs. | 3",
        "Consider an associate-level certification | Structured revision of core services. | 20",
      ],
      [
        "Cloud interview scenarios | Troubleshoot outages and design for availability. | 6",
        "Hands-on lab practice | Timed setup tasks. | 8",
        "Explain security choices | Networking, IAM and encryption decisions. | 3",
      ],
      readiness("cloud engineer"),
    ],
  },
  {
    slug: "cybersecurity-analyst",
    name: "Cybersecurity Analyst",
    icon: "shield-check",
    summary: "Detect, investigate and respond to security threats.",
    intro:
      "Cybersecurity analysts monitor systems, investigate alerts and help organisations reduce risk. Curiosity and careful documentation are key strengths.",
    foundations: ["Networking", "Operating systems", "Security principles", "Scripting basics"],
    tools: ["Wireshark", "A SIEM platform", "Linux and Windows logs", "Nmap", "Python"],
    projects: ["Home lab with log monitoring", "Phishing analysis report", "Vulnerability scan and remediation plan", "Incident response write-up"],
    phases: [
      [
        "Networking for security | TCP/IP, DNS, HTTP and common ports. | 10",
        "Operating systems | Linux and Windows internals, users and logs. | 10",
        "Security principles | CIA triad, least privilege and defence in depth. | 4",
      ],
      [
        "Threats and attacks | Malware, phishing, social engineering and common exploits. | 6",
        "Log analysis | Reading system, firewall and authentication logs. | 8",
        "Identity and access management | MFA, password policy and access reviews. | 4",
      ],
      [
        "Build a home lab | Virtual machines, logging and traffic capture. | 10",
        "SIEM basics | Ingest logs, write searches and triage alerts. | 10",
        "Vulnerability scanning | Scan, prioritise and recommend fixes. | 6",
      ],
      [
        "Incident response | Preparation, detection, containment and recovery. | 8",
        "Threat intelligence and frameworks | MITRE ATT&CK and NIST concepts. | 6",
        "Scripting for automation | Parse logs and enrich alerts with Python. | 8",
      ],
      [
        "Portfolio: incident investigation report | Professional write-up of a lab scenario. | 8",
        "Portfolio: hardening guide | Secure a system and document each step. | 6",
        "Consider an entry-level security certification | Structured study plan. | 30",
      ],
      [
        "Security interview questions | Protocols, attacks and defensive controls. | 6",
        "Scenario walkthroughs | How you would respond to a suspicious login. | 4",
        "Hands-on challenge practice | Capture-the-flag style exercises. | 10",
      ],
      readiness("cybersecurity analyst"),
    ],
  },
  {
    slug: "business-analyst",
    name: "Business Analyst",
    icon: "briefcase",
    summary: "Translate business needs into clear requirements and better processes.",
    intro:
      "Business analysts connect stakeholders and delivery teams. Communication, structured thinking and domain knowledge from earlier roles transfer especially well.",
    foundations: ["Business processes", "Stakeholder communication", "Spreadsheets", "Basic SQL"],
    tools: ["Excel", "Process mapping (BPMN)", "Jira or similar", "Power BI", "Documentation tools"],
    projects: ["Process improvement case study", "Requirements document for an app", "KPI dashboard", "User story backlog"],
    phases: [
      [
        "Role of a business analyst | Responsibilities, deliverables and the delivery lifecycle. | 3",
        "Business process fundamentals | Inputs, outputs, owners and pain points. | 4",
        "Spreadsheet skills | Formulas, pivots and charts. | 6",
      ],
      [
        "Requirements elicitation | Interviews, workshops and observation. | 6",
        "Writing requirements and user stories | Acceptance criteria and prioritisation. | 6",
        "Process mapping | As-is and to-be diagrams with BPMN. | 6",
      ],
      [
        "Analyse a real process | Find bottlenecks and estimate impact. | 8",
        "Agile ways of working | Scrum events, backlogs and refinement. | 4",
        "SQL for business analysts | Query data to validate assumptions. | 8",
      ],
      [
        "Data storytelling | Turn analysis into decisions with dashboards. | 6",
        "Stakeholder management | Influence, negotiation and conflict resolution. | 4",
        "Solution evaluation | Measure whether a change delivered value. | 4",
      ],
      [
        "Portfolio: requirements pack | BRD, user stories and process maps for a sample product. | 10",
        "Portfolio: improvement case study | Problem, analysis, recommendation and impact. | 8",
        "Present your case study | Short slide deck and recording. | 3",
      ],
      [
        "Behavioural interviews | Stakeholder and conflict stories using STAR. | 4",
        "Case exercises | Elicit requirements for a scenario live. | 6",
        "Domain knowledge refresh | Learn the industry you are targeting. | 4",
      ],
      readiness("business analyst"),
    ],
  },
  {
    slug: "digital-marketing-analyst",
    name: "Digital Marketing Analyst",
    icon: "megaphone",
    summary: "Measure and improve marketing performance across channels.",
    intro:
      "Digital marketing analysts track campaigns, audiences and conversions, then recommend where to invest. It blends creativity with numbers.",
    foundations: ["Marketing funnel", "Spreadsheets", "Web analytics concepts", "Customer segmentation"],
    tools: ["Google Analytics", "Google Search Console", "Ads platforms", "Spreadsheets", "Looker Studio or Power BI"],
    projects: ["Campaign performance report", "SEO audit", "Customer segmentation analysis", "Marketing dashboard"],
    phases: [
      [
        "Marketing fundamentals | Funnel, channels, positioning and audiences. | 4",
        "Spreadsheets for marketers | Formulas, pivots and charts. | 6",
        "Metrics that matter | CTR, CPC, CAC, ROAS, conversion rate and LTV. | 4",
      ],
      [
        "Web analytics | Events, conversions, attribution and reports. | 8",
        "SEO fundamentals | Keywords, on-page, technical SEO and content. | 8",
        "Paid advertising basics | Campaign structure, bidding and targeting. | 6",
      ],
      [
        "Analyse a campaign | Compare channels and recommend budget shifts. | 6",
        "Build a marketing dashboard | Weekly KPIs in Looker Studio or Power BI. | 8",
        "A/B testing for marketing | Test design and interpretation. | 4",
      ],
      [
        "Customer segmentation | Cohorts, RFM and personas. | 6",
        "Marketing automation and email | Journeys, segmentation and metrics. | 4",
        "SQL for marketing data | Query campaign and customer data. | 8",
      ],
      [
        "Portfolio: SEO audit | Audit a real site with prioritised fixes. | 8",
        "Portfolio: campaign analysis | Present insights and recommendations. | 8",
        "Write case studies on LinkedIn | Share learning publicly. | 3",
      ],
      [
        "Marketing analytics interview questions | Attribution, metrics and experiments. | 4",
        "Case exercise | Diagnose a drop in conversions. | 4",
        "Tool demonstrations | Walk through your dashboard confidently. | 2",
      ],
      readiness("digital marketing analyst"),
    ],
  },
  {
    slug: "ui-ux-designer",
    name: "UI/UX Designer",
    icon: "palette",
    summary: "Design useful, usable and beautiful digital products.",
    intro:
      "UI/UX designers research user needs and design interfaces that solve real problems. Empathy and clear communication, often strengthened during career breaks, are central skills.",
    foundations: ["Design principles", "User-centred thinking", "Typography and colour", "Accessibility"],
    tools: ["Figma", "FigJam or Miro", "Prototyping", "Usability testing tools"],
    projects: ["App redesign case study", "Design system starter", "Usability study report", "Responsive website design"],
    phases: [
      [
        "Design principles | Hierarchy, contrast, alignment, spacing and consistency. | 6",
        "Typography and colour | Type scales, pairing and accessible palettes. | 5",
        "UX fundamentals | User needs, mental models and usability heuristics. | 5",
      ],
      [
        "Figma essentials | Frames, auto layout, components and variants. | 10",
        "User research | Interviews, surveys and synthesis. | 6",
        "Information architecture | Navigation, sitemaps and card sorting. | 4",
      ],
      [
        "Wireframes to high fidelity | Iterate a flow from sketch to polished UI. | 10",
        "Prototyping | Interactive prototypes for testing. | 5",
        "Usability testing | Plan, run and report a small test. | 6",
      ],
      [
        "Design systems | Tokens, components and documentation. | 8",
        "Accessibility in depth | WCAG basics, contrast, focus and screen readers. | 5",
        "Designer–developer handoff | Specs, states and responsive behaviour. | 4",
      ],
      [
        "Case study 1: redesign | Problem, research, iterations and outcome. | 15",
        "Case study 2: new feature | End-to-end process with testing. | 15",
        "Portfolio website | Present case studies clearly and briefly. | 6",
      ],
      [
        "Portfolio presentation practice | Tell the story of one case study in 10 minutes. | 4",
        "Design challenge practice | Timed whiteboard or take-home exercise. | 6",
        "Critique and feedback | Give and receive design feedback professionally. | 2",
      ],
      readiness("UI/UX designer"),
    ],
  },
  {
    slug: "seo-specialist",
    name: "SEO Specialist",
    icon: "search",
    summary: "Help websites get found on Google and grow organic traffic.",
    intro:
      "SEO specialists research what people search for, improve websites so search engines understand them, and track the traffic and leads that follow. It suits curious people who enjoy writing, analysis and steady improvement.",
    foundations: ["How search engines work", "Search intent", "Content and copywriting basics", "Spreadsheets"],
    tools: ["Google Search Console", "Google Analytics", "Keyword research tools", "Site crawlers", "Spreadsheets"],
    projects: ["Full SEO audit", "Keyword strategy for a niche", "Content brief and optimised page", "Monthly SEO report"],
    phases: [
      [
        "How search engines work | Crawling, indexing, ranking and search intent. | 4",
        "SEO and the marketing funnel | Where organic search fits with paid, social and email. | 3",
        "Spreadsheets for SEO | Formulas, filters and pivots for keyword and page data. | 5",
      ],
      [
        "Keyword research | Search intent, volume, difficulty and keyword mapping. | 8",
        "On-page SEO | Titles, headings, meta descriptions, internal links and content. | 6",
        "Technical SEO basics | Sitemaps, robots.txt, canonicals, redirects and page speed. | 8",
      ],
      [
        "Google Search Console | Performance reports, indexing and fixing issues. | 6",
        "Google Analytics for SEO | Organic traffic, landing pages and conversions. | 6",
        "Content briefs and optimisation | Plan and improve pages that match search intent. | 6",
      ],
      [
        "Link building and digital PR | Earn quality links the ethical way. | 6",
        "Local SEO | Google Business Profile, reviews and local pages. | 4",
        "Structured data and Core Web Vitals | Schema markup and page experience. | 6",
      ],
      [
        "Portfolio: full SEO audit | Audit a real website and prioritise the fixes. | 10",
        "Portfolio: keyword strategy | Research and map keywords for a niche site. | 8",
        "Portfolio: grow a site | Publish, track and report results for four weeks. | 10",
      ],
      [
        "SEO interview questions | Technical, on-page, content and reporting questions. | 4",
        "Case exercise: traffic drop | Diagnose a sudden fall in organic traffic. | 4",
        "Present an SEO report | Explain results and next steps to a stakeholder. | 2",
      ],
      readiness("SEO specialist"),
    ],
  },
  {
    slug: "meta-ads-specialist",
    name: "Meta Ads Specialist",
    icon: "target",
    summary: "Run Facebook and Instagram ad campaigns that bring real results.",
    intro:
      "Meta Ads specialists plan, launch and improve paid campaigns on Facebook and Instagram. They combine creative thinking, audience understanding and numbers, and many businesses of every size need these skills.",
    foundations: ["Marketing funnel", "Audiences and offers", "Ad metrics", "Spreadsheets"],
    tools: ["Meta Ads Manager", "Meta Business Suite", "Meta Pixel and Conversions API", "Google Analytics", "Spreadsheets or Looker Studio"],
    projects: ["Campaign case study", "Creative testing plan", "Campaign performance report", "Retargeting funnel plan"],
    phases: [
      [
        "Digital marketing fundamentals | Funnel, audiences, offers and the customer journey. | 4",
        "How Meta ads work | The auction, delivery, objectives and placements on Facebook and Instagram. | 4",
        "Ad metrics that matter | CPM, CTR, CPC, CPA, ROAS and frequency. | 4",
      ],
      [
        "Meta Business Suite and Ads Manager | Business portfolio, ad accounts, pages and permissions. | 5",
        "Campaign structure | Campaigns, ad sets and ads; choosing objectives and budgets. | 6",
        "Audience targeting | Core, custom, lookalike and broad audiences. | 6",
      ],
      [
        "Ad creative and copy | Hooks, formats (image, video, carousel, Reels) and copy that converts. | 8",
        "Meta Pixel and Conversions API | Events, conversion tracking and testing events. | 6",
        "Launch a practice campaign | Set up a small campaign from start to finish. | 6",
      ],
      [
        "Testing and optimisation | A/B tests, creative testing and reading results. | 6",
        "Retargeting and funnels | Warm audiences, sequences and offers. | 5",
        "Scaling and budgets | When and how to scale, budget types and bid strategies. | 5",
      ],
      [
        "Portfolio: campaign case study | Objective, setup, results and learnings. | 8",
        "Portfolio: creative test plan | Design and document a creative testing plan. | 6",
        "Portfolio: performance report | A clear dashboard and insights for one campaign. | 6",
      ],
      [
        "Meta Ads interview questions | Objectives, audiences, metrics and attribution. | 4",
        "Case exercise: rising costs | Diagnose a jump in cost per result and propose fixes. | 4",
        "Walk through your ads account | Explain your structure and decisions confidently. | 2",
      ],
      readiness("Meta Ads specialist"),
    ],
  },
];
