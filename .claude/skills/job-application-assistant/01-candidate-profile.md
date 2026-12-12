---
framework_version: 1.2.0
---

# Candidate Profile

## Identity
- **Name:** Harshit Singh
- **Location:** Greater Noida, India
- **Phone:** +91 9794986314
- **Email:** harshitsingh2807@gmail.com
- **LinkedIn:** https://www.linkedin.com/in/harshitsinggh070/
- **GitHub:** https://github.com/harshitsingh070
- **Portfolio:** https://harshitcodes.dev/
- **LeetCode:** https://leetcode.com/u/HarshitSingh070/
- **Status:** Final-year B.Tech Information Technology student (2023-2027), graduating 2027. Seeking internship and entry-level software engineering roles.
- **Constraints:** Remote roles accepted from anywhere worldwide (preferred). Onsite/hybrid roles only within India (NCR preferred; relocation elsewhere in India acceptable); onsite/hybrid outside India is a hard no. No fixed stipend expectation.

### Work authorization
<!-- One entry per country you apply in, always naming the country, entries separated by "; ".
"Denmark: citizen, no sponsorship needed" skips the Eligibility Gate for postings in Denmark only.
Otherwise give your permit and your answer to "Will you now or in the future require visa sponsorship?",
for example "United Kingdom: Graduate visa until 2027-06, requires sponsorship". Read by the Eligibility
Gate in 04-job-evaluation.md; /setup asks. -->
- **Work authorization:** [YOUR_WORK_AUTHORIZATION]

### Languages

| Language | Level | Notes |
|----------|-------|-------|
| Hindi | Native | |
| English | Professional working proficiency | CV, coursework, and open-source collaboration all in English |

## Education

| Degree | Period | Institution | Key Topics |
|--------|--------|-------------|------------|
| B.Tech in Information Technology | 2023-2027, in progress (expected 2027) | Dronacharya Group of Institutions, Greater Noida, India | CGPA 7.2; DSA, OOP, DBMS, Operating Systems |
| Class XII (CBSE), 80% | 2023 | Saraswati V Mandir Vivekanand Nagar, Sultanpur, Uttar Pradesh | |
| Class X (CBSE), 81% | 2021 | Saraswati V Mandir Vivekanand Nagar, Sultanpur, Uttar Pradesh | |

## Professional Experience

No formal employment yet: final-year student. Software engineering experience comes from merged open-source contributions and self-built production projects, listed below.

## Independent Projects

- **Apache Wayang (Apache Software Foundation) - Open Source Contributor** (Remote): 5 merged pull requests in a distributed data-processing framework, plus 1 merged website documentation PR.
  - Fixed empty-list handling in `JavaReduceByOperator`, where grouped values were discarded when the second list was empty ([PR #837](https://github.com/apache/wayang/pull/837), merged).
  - Diagnosed a null-connection bug in `GenericJdbcExecutor` (connection initialization had been commented out) and restored the JDBC connection lifecycle using the current API, adding 4 regression tests with all CI checks passing ([PR #809](https://github.com/apache/wayang/pull/809), merged).
  - Root-caused a non-deterministic JVM native-memory crash in `TensorflowModelTest` to unclosed EagerSession/Tensor resources racing GC at JVM shutdown; fixed with try-with-resources and validated by reproducing the crash and re-testing ([PR #781](https://github.com/apache/wayang/pull/781), merged).
  - Authored JDBC driver documentation through multiple rounds of maintainer review ([PR #722](https://github.com/apache/wayang/pull/722), merged).
  - Replaced Incubator-era project references across code, release scripts, and Python configuration ([PR #845](https://github.com/apache/wayang/pull/845), merged) and resolved issue #842 with a companion [website PR #132](https://github.com/apache/wayang-website/pull/132), merged.
- **MatchIQ - AI-Native ATS Platform** ([GitHub](https://github.com/harshitsingh070/MatchIQ), Jul 2026 - Present): Java, Spring Boot 3.3 (Java 21), Python, FastAPI, React, PostgreSQL/pgvector. Multi-tier system: PDF parsing (pdfplumber), 384-dim embeddings (sentence-transformers), cosine-similarity ranking via a pgvector ivfflat index, multi-provider LLM fallback (OpenRouter, Groq), regex-based skill-gap analysis as a non-LLM fallback, JWT auth with Spring Security across Student/Recruiter/Placement-Cell roles, 7-table schema, eligibility filtering and DRAFT to PUBLISHED approval states.
- **Discipify - Gamified Productivity Platform** ([Live](https://focusforge-frontend.vercel.app/), Feb 2026 - Present): Spring Boot, React, PostgreSQL, JWT. 10+ REST APIs, admin dashboard, PostgreSQL indexing and API-contract redesign, tests across auth/validation/data-integrity edge cases; shipped from zero to live deployment.
- **GhoomLo - Budget-First Travel Planner** ([GitHub](https://github.com/harshitsingh070/GhumLo), Oct 2026): Java, Spring Boot, React, SerpApi, Groq. Concurrent pipeline orchestrating 4 SerpApi searches (flights, hotels, attractions, restaurants); budget optimization across Saver, Balanced, and Comfort modes; greedy nearest-neighbor itinerary engine using Haversine distance; sliding-window rate limiting, 6-hour in-memory failure backoff, prompt-injection filtering; 23 automated tests covering optimization, itinerary generation, validation, security, CORS, and health checks.
- **Synthetic Media Detector** ([GitHub](https://github.com/harshitsingh070/synthetic-media-detector), Aug 2025): Machine-learning inference pipeline integrated with Spring Boot REST APIs for real-time synthetic-media classification; Dockerized microservices with integration tests covering API contracts and inter-service failures.

## Technical Skills

### Programming & ML
- **Java** (primary): Spring Boot, Spring Security, JUnit, JDBC
- **Python**: FastAPI, pdfplumber, sentence-transformers, LLM API integration (OpenRouter, Groq)
- **JavaScript / TypeScript**: React
- **SQL**: PostgreSQL (schema design, joins, indexing, query optimization), pgvector
- **C / C++**: academic coursework and DSA practice
- **AI/GenAI**: RAG pipelines, embeddings, vector similarity search, LLM API integration; AI-assisted development with Claude Code, GitHub Copilot, Cursor

### Domain Expertise
- Backend and API engineering (REST design, JWT auth, microservices)
- Distributed systems and concurrency: multi-service architectures, parallel API orchestration, rate limiting and failure backoff
- AI-integrated product development (LLM/RAG features in production-style systems)
- Data structures and algorithms: 450+ problems solved (200+ Medium, 70+ Hard) on LeetCode/GeeksforGeeks

### Software & Tools
- Git, Docker, Postman, JUnit, Linux/Unix CLI, CI/CD, AWS fundamentals (IAM, EC2, S3), Supabase

## Publications

None.

## Awards

- [AWS Cloud Essentials Knowledge Badge](https://www.credly.com/badges/38cd002e-76dc-41d1-b23c-c10fc8758a48/public_url) - AWS (2026)
- [Oracle Java Foundations](https://mylearn.oracle.com/ou/learning-path/oracle-java-foundations/79726) - Oracle (Aug 2025)
- [SQL Essential Training](https://drive.google.com/file/d/1xkH43wcogyUBXyvWu2gKhCgePcCWStuo/view?usp=drive_link) - LinkedIn Learning (Dec 2025)
- [Generative AI](https://pwskills.com/learn/certificate/d5a2bb88-7a27-4b13-8840-748ea46e820b/) - Microsoft / PW Skills (Mar 2026)
- [Google AI Essentials](https://www.coursera.org/account/accomplishments/verify/ZW4ZQUPPUU04) - Google (2025)
- [Networking Basics](https://drive.google.com/file/d/1hjolAwcUW_S9hHsuH0KuQ13VvyQYnaRv/view?usp=drive_link) - Cisco (2025)
- 450+ DSA problems solved (200+ Medium, 70+ Hard) - LeetCode/GeeksforGeeks (2025-2026)

## References

More references available upon request.
