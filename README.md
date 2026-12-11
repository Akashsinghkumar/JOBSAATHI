# JobSaathi

> **Status: Active Development (Work in Progress)**
> JobSaathi is currently in its active development phase. The responsive frontend experience (mobile, tablet, and desktop) is implemented with interactive mock data, while live backend APIs, database persistence, and authentication services are being integrated.

**JobSaathi** is a responsive career and job-hunting companion built for students and freshers. It brings together personalized job matching, official career-page scanning, ATS-friendly resume & cover letter tailoring, application tracking, interview mock tests, and a bilingual (Hindi/English) AI assistant in one unified interface.

---

## Features

- **Personalized Job Matches & Filters (Home)**
  - Search jobs by role, company, location, or skill.
  - Filter by category tabs (`Home`, `Jobs`, `Companies`, `Internships`) and job type (`Full Time`, `Part Time`, `Remote`, `Fresher`).
  - View live profile-to-JD match scores, bookmark jobs, and inspect matched vs. missing skills.
- **Career Page Scanner**
  - Simulates scanning official company career portals (e.g., TCS, Infosys, Wipro, Cognizant) with compliance-first handoff (no automated form-spamming).
- **ATS Resume & Cover Letter Tailoring**
  - Generates a job-specific professional summary and tailored cover letter.
  - Highlights missing JD keywords so you can add them directly to your profile and export a clean single-column **PDF Resume** via print/export.
- **Application Tracker (`Tracker` / `Wishlist`)**
  - Track applications across statuses: `Saved`, `Applied`, `Interview`, `Offer`, and `Rejected`.
  - Filter by status, search logged applications, or log new applications via the 3-step **Log Application** wizard.
- **Saathi AI (Bilingual Hinglish Assistant)**
  - Interactive chat assistant supporting Hindi/English (Hinglish) prompts for scanning career sites, identifying skill gaps, and preparing tailored resumes.
- **My Profile Board & Mock Interview Prep**
  - Manage core technical skills (dynamically recalculates job match percentages).
  - Explore recommended courses to close skill gaps.
  - Take company-specific MCQ mock tests (TCS, Amazon, Deloitte) — scoring **80%+** unlocks the corresponding reward skill on your profile.
- **Login & Registration UI**
  - Includes **Welcome Back (Login)** and **Create Account (Register)** screens accessible from the **My Profile Board** header or navigation drawer/sidebar.
- **Fully Responsive Design**
  - **Mobile**: Full-width edge-to-edge layout with slide-out menu drawer, floating chat button, and pill bottom navigation.
  - **Tablet**: 2-column responsive grids for jobs, tracker cards, and dashboard widgets.
  - **Desktop**: Persistent teal sidebar navigation with multi-column content grids.

---

## How to Use

1. **Browse & Filter Jobs**:
   - On the **Home** screen, use the top search bar, sub-tabs (`Home`, `Jobs`, `Companies`, `Internships`), or quick filter tiles (`Full Time`, `Part Time`, `Remote`, `Fresher`) to find matching roles.
   - Click the **QR/Scanner** icon next to the search bar (or **Scan Now** in the Career Page Scanner card) to scan for new openings.
2. **Tailor Your Resume & Apply**:
   - Click **Tailor Resume** on any job card to customize your summary, add missing JD skills, edit your cover letter, and click **Download PDF Resume**.
   - Click **Apply Now** to open the external career page handoff modal and log the application.
3. **Track Applications**:
   - Open **Wishlist / Tracker** to filter applications by stage (`Saved`, `Applied`, `Interview`, `Offer`, `Rejected`) and update statuses inline.
   - Use **Jobs / Log Application** (`+` button) to manually record a new application in 3 steps.
4. **Use Saathi AI**:
   - Tap the floating **Chat** button (or **Saathi AI** in the sidebar/menu) and type a query or pick a suggestion chip (e.g., *"Scan career sites now"*, *"Missing skills details"*).
5. **Grow Skills & Take Mock Tests**:
   - Open **Profile / My Profile Board** to add or remove skills, add skills from **Close Your Skill Gaps**, or start a **Mock Test** to earn skill badges.

---

## Tech Stack

- **Frontend**: React 19, Vite 8
- **Icons**: Lucide React
- **Styling**: Custom responsive CSS (`src/index.css`) with CSS variables
- **Linting**: Oxlint

---

## Getting Started (Local Setup)

### Prerequisites
- Node.js (v18+ recommended)
- npm

### Installation & Running

```bash
# 1. Clone the repository
git clone https://github.com/Akashsinghkumar/JOBSAATHI.git
cd JOBSAATHI

# 2. Install dependencies
npm install

# 3. Start the development server
npm run dev
```

Open the local URL shown in your terminal (for example, `http://localhost:5173/`).

### Available Scripts

| Command | Description |
| --- | --- |
| `npm run dev` | Starts the Vite development server with HMR |
| `npm run build` | Builds the production bundle into `dist/` |
| `npm run preview` | Previews the production build locally |
| `npm run lint` | Runs `oxlint` across the project |

---

## Project Structure

```text
Job_sathi/
├── public/
│   └── JobSaathi.svg          # App icon / logo
├── src/
│   ├── assets/
│   │   └── JobSaathi.svg      # Brand logo used in headers & sidebars
│   ├── data/
│   │   ├── courses.js         # Skill-gap course recommendations
│   │   ├── mockJobs.js        # Sample job listings & JDs
│   │   └── mockTests.js       # Company-specific MCQ mock tests
│   ├── utils/
│   │   └── resumeTemplates.js # Match score, summary & cover letter helpers
│   ├── App.jsx                # Main application screens, modals & state
│   ├── index.css              # Theme variables & mobile/tablet/desktop CSS
│   └── main.jsx               # React entry point
├── index.html
├── package.json
└── vite.config.js
```

---

## Roadmap (In Progress)

- [ ] Backend API integration for real job feeds & user accounts
- [ ] Persistent database storage for profiles, saved jobs, and applications
- [ ] Live LLM integration for Saathi AI & automated resume parsing
