/**
 * Experience and résumé content. Wording follows the résumé; dates are the
 * résumé's own. Nothing here implies current employment or availability.
 */

export interface Role {
  company: string;
  title: string;
  start: string; // "Jan 2023"
  end: string; // "Aug 2026"
  location: string;
  scope: string;
  highlights: string[];
  /** Full bullet list for the printable résumé. */
  bullets: string[];
}

export const roles: Role[] = [
  {
    company: "Azumo",
    title: "Staff Full Stack & AI Automation Engineer",
    start: "Jan 2023",
    end: "Aug 2026",
    location: "San Francisco, CA, US",
    scope: "Architecture, AI automation and mentoring",
    highlights: [
      "Led the architecture and development of a cloud-native, AI-powered SaaS platform: 35,000+ daily active users, 2.5M+ API requests a day.",
      "Built document processing (120,000+ documents a month, 97% field extraction accuracy) and enterprise RAG retrieval (500,000+ documents, retrieval time down 80%).",
      "Mentored 12+ engineers and set architectural standards; partnered with leadership on automation initiatives generating $350K+ in annual operational savings.",
    ],
    bullets: [
      "Led the architecture and development of a cloud-native, AI-powered SaaS platform supporting 35,000+ daily active users and processing 2.5M+ API requests daily, leveraging Python, FastAPI, Django, Node.js, TypeScript, React, and Next.js.",
      "Architected distributed microservices using REST, GraphQL, Apache Kafka, and RabbitMQ, increasing system throughput by 65%, reducing API latency by 42%, and achieving 99.99% platform availability.",
      "Designed and deployed production-grade AI agents using OpenAI, Claude, LangChain, and LangGraph to automate complex business workflows, reducing manual intervention by 75% and saving 1,800+ engineering and operational hours annually.",
      "Engineered enterprise RAG pipelines using Pinecone, pgvector, embeddings, and semantic search, enabling intelligent retrieval across 500,000+ documents and reducing information retrieval time by 80%.",
      "Developed end-to-end workflow automation solutions using n8n, Make, Python, webhooks, and third-party APIs, integrating 35+ business applications across CRM, ERP, finance, and customer support operations.",
      "Built AI-powered document processing pipelines combining OCR, LLMs, structured outputs, and automated validation, processing 120,000+ documents monthly with 97% field extraction accuracy.",
      "Delivered high-performance web applications using React, Next.js, TypeScript, Zustand, TanStack Query, and Tailwind CSS, improving page load speed by 58% and reducing frontend bundle size by 37%.",
      "Optimized PostgreSQL, MongoDB, and Redis infrastructure through database partitioning, advanced indexing, query optimization, and distributed caching, reducing average query execution time by 68%.",
      "Implemented LLM evaluation frameworks, intelligent model routing, semantic caching, and prompt optimization, reducing AI inference costs by 46% while maintaining response quality and reliability.",
      "Architected secure payment and subscription infrastructure using Stripe, PayPal, and automated billing workflows, supporting 25,000+ monthly transactions and reducing payment failures by 28%.",
      "Established cloud-native infrastructure using AWS, Docker, Kubernetes, Terraform, GitHub Actions, and Jenkins, accelerating deployment cycles by 72% and reducing infrastructure costs by 33%.",
      "Implemented enterprise authentication and authorization using OAuth 2.0, OpenID Connect, JWT, RBAC, and SSO, strengthening application security across distributed services and AI integrations.",
      "Introduced centralized observability using OpenTelemetry, Prometheus, Grafana, and Datadog, reducing mean time to recovery (MTTR) by 55% through proactive monitoring and automated incident detection.",
      "Provided technical leadership and mentorship to 12+ engineers, establishing architectural standards, engineering best practices, AI adoption strategies, and cross-team development processes.",
      "Partnered with executive leadership, product managers, and engineering teams to define technical roadmaps, evaluate emerging AI technologies, and deliver automation initiatives generating $350K+ in annual operational savings.",
    ],
  },
  {
    company: "WEBDADDY",
    title: "Full Stack & AI Automation Engineer",
    start: "Dec 2018",
    end: "Nov 2022",
    location: "Singapore",
    scope: "Platforms, integrations and delivery",
    highlights: [
      "Developed enterprise inventory management platforms supporting 22,000+ daily transactions.",
      "Ran 850,000+ background jobs a month at 99.95% uptime on RabbitMQ, Celery and Redis; automated procurement, reconciliation and reporting, saving 45+ hours a week.",
      "Established automated testing and CI/CD: 94% test coverage, production defects down 41%.",
    ],
    bullets: [
      "Developed enterprise inventory management platforms using Python, Django, Laravel, Node.js, Vue.js, and TypeScript, supporting 22,000+ daily transactions.",
      "Built REST and GraphQL APIs integrating 18+ enterprise systems, including ERP, CRM, and warehouse management platforms.",
      "Implemented asynchronous processing with RabbitMQ, Celery, and Redis, handling 850,000+ monthly background jobs with 99.95% uptime.",
      "Automated procurement, inventory reconciliation, and reporting workflows using Python, saving 45+ hours weekly.",
      "Optimized PostgreSQL, MySQL, and Redis performance, reducing API response times by 54%.",
      "Built reusable Vue.js and TypeScript components, improving page load speed by 47%.",
      "Implemented OAuth 2.0, JWT, and role-based access controls to secure enterprise applications.",
      "Established automated testing and CI/CD pipelines, achieving 94% test coverage and reducing production defects by 41%.",
    ],
  },
  {
    company: "VINOVA",
    title: "Software Developer",
    start: "Nov 2015",
    end: "Oct 2018",
    location: "Singapore",
    scope: "Product engineering",
    highlights: [
      "Built enterprise CRM solutions serving 8,500+ monthly users, with REST APIs connecting 12+ business applications.",
      "Automated sales and customer-management workflows, cutting manual processing by 30%.",
      "Supported a Google Cloud migration that reduced infrastructure costs by 18%.",
    ],
    bullets: [
      "Built enterprise CRM solutions using Python, Flask, Node.js, React, and Angular, serving 8,500+ monthly users.",
      "Engineered REST APIs connecting 12+ business applications and third-party services.",
      "Automated sales and customer management workflows, reducing manual processing by 30%.",
      "Optimized frontend components and backend services, improving application performance by 38%.",
      "Secured customer data through JWT authentication, access controls, and API validation.",
      "Supported Google Cloud migration, reducing infrastructure costs by 18% and improving service reliability.",
      "Expanded automated testing with PHPUnit and Selenium, cutting production defects by 27%.",
    ],
  },
];

export const education = {
  degree: "Bachelor of Computer Science",
  school: "University of Singapore",
  period: "2011–2015",
  location: "Singapore",
};

export const resumeSummary =
  "Staff Full Stack & AI Automation Engineer with 10+ years of experience building scalable SaaS platforms, distributed systems, and intelligent automation solutions. Deep expertise in Python, TypeScript, React, Next.js, and cloud-native architecture, with hands-on experience delivering production-ready AI agents, RAG pipelines, and LLM-powered applications. Led engineering initiatives supporting 35,000+ daily active users, reducing manual workloads by 75%, and generating over $350K in annual operational savings. Experienced in mentoring engineers, shaping technical strategy, and translating complex business challenges into reliable, maintainable software.";

export const skills: { group: string; items: string }[] = [
  { group: "Languages", items: "Python, JavaScript, TypeScript, PHP, SQL, HTML5, CSS3" },
  { group: "Backend", items: "FastAPI, Django, Flask, Node.js, Laravel, REST APIs, GraphQL, microservices, asynchronous processing" },
  { group: "Frontend", items: "React, Next.js, Vue.js, Angular, Zustand, TanStack Query, Tailwind CSS" },
  { group: "Generative AI & LLMs", items: "OpenAI API, Claude API, LangChain, LangGraph, AI agents, prompt engineering, structured outputs, LLM evaluation, model routing, semantic caching" },
  { group: "RAG & vector search", items: "Retrieval-augmented generation, Pinecone, pgvector, vector embeddings, semantic search, document indexing" },
  { group: "Automation", items: "n8n, Make, Python automation, webhooks, third-party API integrations, CRM & ERP automation, OCR, intelligent document processing" },
  { group: "Data & messaging", items: "PostgreSQL, MySQL, MongoDB, Redis, Apache Kafka, RabbitMQ, Celery" },
  { group: "Cloud & DevOps", items: "AWS, Google Cloud Platform, Docker, Kubernetes, Terraform, GitHub Actions, Jenkins, CI/CD" },
  { group: "Testing & observability", items: "Automated testing, PHPUnit, Selenium, OpenTelemetry, Prometheus, Grafana, Datadog" },
  { group: "Security", items: "OAuth 2.0, OpenID Connect, JWT, RBAC, SSO, API security" },
  { group: "Payments & business systems", items: "Stripe, PayPal, subscription billing, CRM, ERP, inventory and warehouse management systems" },
  { group: "Leadership", items: "Solution architecture, engineering mentorship, technical roadmapping, architectural standards, AI adoption strategy" },
];
