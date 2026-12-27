# CareerGraph AI – Intelligent Career Navigator 🚀

**An AI-powered career guidance platform that helps users understand their professional strengths, analyze job compatibility, discover career opportunities, and build personalized learning roadmaps.**

CareerGraph AI uses Natural Language Processing (NLP), semantic similarity, and recommendation techniques to connect a candidate's skills and experience with relevant career opportunities.

## ✨ Features

### 1. AI Resume Analyzer
- Upload and analyze PDF resumes.
- Extract professional information and technical skills.
- Identify important details from resume content.
- Store resume analysis records in PostgreSQL.

### 2. Intelligent Job Matching
- Compare resumes against job descriptions.
- Calculate semantic similarity using Sentence Transformers.
- Identify matching and missing skills.
- Generate an overall job compatibility score.

### 3. Career Recommendations
- Discover career paths based on extracted skills.
- Identify relevant professional roles.
- Get career recommendations based on your profile.

### 4. Personalized Learning Roadmap
- Identify skills that need improvement.
- Generate structured learning recommendations.
- Organize learning goals into actionable steps.

### 5. AI Job Finder
- Search for job opportunities using external job providers.
- Discover remote and India-based job listings.
- View job descriptions, company information, and application links.
- Calculate resume-based job relevance scores.

### 6. Dashboard & Career History
- Track uploaded resumes and completed analyses.
- View career recommendations and learning roadmaps.
- Access previous analysis records.
- Download career reports in PDF format.

### 7. Modern User Interface
- Responsive Next.js interface.
- Minimal black-and-white design.
- Dark and light theme support.
- Sidebar-based navigation.

---

## 🛠️ Technology Stack

| Category | Technologies |
|---|---|
| Frontend | Next.js, React.js, TypeScript |
| Styling | Tailwind CSS |
| Backend | Python, FastAPI |
| Database | PostgreSQL |
| ORM | SQLAlchemy |
| AI / NLP | Sentence Transformers |
| Embedding Model | all-MiniLM-L6-v2 |
| Similarity | Scikit-learn, Cosine Similarity |
| Resume Processing | PyMuPDF |
| PDF Reports | ReportLab |
| Job Data | Adzuna API, Remotive API |
| Version Control | Git, GitHub |

---

## 🧠 How It Works

1. **Resume Upload:** The user uploads a PDF resume.
2. **Text Extraction:** The backend extracts text and identifies technical skills.
3. **Semantic Analysis:** Sentence Transformers convert resume and job-description text into embeddings.
4. **Job Matching:** Semantic similarity and skill overlap are used to calculate compatibility.
5. **Skill Gap Detection:** The platform identifies matching and missing skills.
6. **Career Recommendations:** The recommendation engine suggests relevant career paths.
7. **Learning Roadmap:** The platform generates learning recommendations based on identified skill gaps.
8. **Job Discovery:** External job providers supply listings that can be evaluated against the candidate's profile.

---

## 📁 Project Structure

```text
CareerGraph-AI/
│
├── backend/
│   ├── app/
│   │   ├── models/
│   │   ├── routes/
│   │   ├── services/
│   │   └── database.py
│   │
│   ├── main.py
│   ├── requirements.txt
│   └── .gitignore
│
├── frontend/
│   ├── public/
│   ├── src/
│   │   ├── app/
│   │   │   ├── careers/
│   │   │   ├── history/
│   │   │   ├── jobs/
│   │   │   ├── matching/
│   │   │   ├── resume/
│   │   │   ├── roadmap/
│   │   │   ├── globals.css
│   │   │   ├── layout.tsx
│   │   │   └── page.tsx
│   │   │
│   │   └── components/
│   │       └── Sidebar.tsx
│   │
│   ├── package.json
│   └── next.config.ts
│
├── .gitignore
└── README.md
```

---

## ⚙️ Installation & Setup

### Prerequisites

Install the following:

- Python 3.10+
- Node.js and npm
- PostgreSQL
- Git
- Visual Studio Code

### 1. Clone the Repository

```bash
git clone https://github.com/atharv-dhupkar22/CareerGraph-AI.git
cd CareerGraph-AI
```

### 2. Backend Setup

Navigate to the backend directory:

```bash
cd backend
```

Create a Python virtual environment:

```bash
python -m venv .venv
```

Activate it on Windows PowerShell:

```powershell
.\.venv\Scripts\Activate.ps1
```

Install dependencies:

```bash
pip install -r requirements.txt
```

### 3. Configure Backend Environment

Create a `.env` file inside the `backend` directory.

```env
DATABASE_URL=postgresql+psycopg://USERNAME:PASSWORD@HOST:5432/DATABASE_NAME

ADZUNA_APP_ID=YOUR_ADZUNA_APP_ID
ADZUNA_APP_KEY=YOUR_ADZUNA_APP_KEY
```

Replace the placeholders with your own PostgreSQL and Adzuna credentials.

Never upload your `.env` file or API credentials to GitHub.

### 4. Start the Backend

From the `backend` directory:

```bash
uvicorn main:app --reload
```

Backend:

```text
http://127.0.0.1:8000
```

Interactive API documentation:

```text
http://127.0.0.1:8000/docs
```

### 5. Frontend Setup

Open another terminal and navigate to the frontend:

```bash
cd frontend
```

Install dependencies:

```bash
npm install
```

Create `.env.local` inside the frontend directory:

```env
NEXT_PUBLIC_API_URL=http://127.0.0.1:8000
```

### 6. Start the Frontend

```bash
npm run dev
```

Open the application:

```text
http://localhost:3000
```

---

## 🔗 API Endpoints

| Method | Endpoint | Purpose |
|---|---|---|
| GET | `/` | Backend welcome endpoint |
| GET | `/health` | Application health check |
| GET | `/api/v1/info` | Project information |
| GET | `/api/v1/database/health` | Database connection check |
| POST | `/api/v1/resume/upload` | Upload and analyze resume |
| POST | `/api/v1/matching/analyze` | Analyze job compatibility |
| POST | `/api/v1/career/recommend` | Generate career recommendations |
| GET | `/api/v1/dashboard/overview` | Dashboard information |
| GET | `/api/v1/jobs/search` | Search job opportunities |

For complete request and response schemas, use the interactive FastAPI documentation at `/docs`.

---

## 🔐 Environment Variables

| Variable | Purpose |
|---|---|
| `DATABASE_URL` | PostgreSQL connection string |
| `ADZUNA_APP_ID` | Adzuna application ID |
| `ADZUNA_APP_KEY` | Adzuna application key |
| `NEXT_PUBLIC_API_URL` | Backend API URL used by the frontend |

Keep all credentials private. Use environment-variable settings on deployment platforms rather than committing secret files.

---

## 🚀 Future Improvements

- User authentication and authorization.
- Saved jobs and personalized bookmarks.
- Advanced career recommendation algorithms.
- More job-provider integrations.
- Improved resume parsing and skill extraction.
- Enhanced analytics and career insights.
- Production deployment and performance optimization.

---

## 🎯 Project Objective

The goal of CareerGraph AI is to make career planning more structured and data-driven by combining AI-based resume analysis, semantic job matching, skill-gap identification, career recommendations, and learning roadmaps in one platform.

Instead of manually comparing skills with job requirements, users can use CareerGraph AI to understand their current profile and identify practical next steps.

---

## 👨‍💻 Author

**Atharv Dhupkar**

Electronics and Computer Science Engineering Graduate

- GitHub: [@atharv-dhupkar22](https://github.com/atharv-dhupkar22)
- Project Repository: [CareerGraph AI](https://github.com/atharv-dhupkar22/CareerGraph-AI)

---

⭐ If you find this project interesting, consider giving the repository a star!
