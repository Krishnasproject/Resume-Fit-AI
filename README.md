# ResumeFit AI 🚀 (Resume-to-JD ATS Analyzer)

ResumeFit AI is a smart, full-stack web application designed to help job seekers optimize their resumes for Applicant Tracking Systems (ATS). 

When companies hire, they use ATS software to filter out resumes that don't match the job description. ResumeFit AI analyzes your resume against any job description, grades it across key categories, identifies missing keywords, and gives you concrete suggestions to improve your match score.

---

## 💡 How It Works (In Simple Terms)

1. **Upload & Paste**: You upload your resume (as a PDF) and paste the job description you are targeting.
2. **Text Extraction**: The app reads the text inside your PDF file.
3. **AI Analysis**: The app securely sends the text of your resume and the job description to **Google Gemini** (advanced AI).
4. **Rubric-based Grading**: The AI evaluates your resume based on a professional 4-part rubric (each worth 25 points, totaling 100 points):
   - **Keyword & Skill Match**: Does your resume mention the skills, tools, and experience listed in the job description?
   - **Impact & Metrics**: Do your bullet points show measurable achievements (e.g., "boosted sales by 20%"), or just list tasks?
   - **Structure & ATS-Parseability**: Is your resume formatted in a way that computer systems can easily read?
   - **Section Completeness & Relevance**: Are standard sections (Experience, Education, Skills) properly tailored?
5. **Result Dashboard**: The app displays your overall score in a circular gauge, lists specific missing keywords, and highlights key weaknesses and actionable improvements.

---

## 🛠️ The Tech Stack (Explained Simply)

* **Frontend (User Interface)**: Built with **React** (a tool for building web pages) and **Vite** (makes building super fast). Styled using **Vanilla CSS** for a futuristic, dark-themed HUD console.
* **Backend (Server)**: Built with **FastAPI** (a high-performance Python framework for building APIs).
* **AI Engine**: Powered by **Google Gemini 2.5 Flash** via the official `google-genai` SDK.
* **PDF Reader**: Uses **pdfplumber**, a Python tool that extracts text from PDF documents.
* **Traffic Control**: Uses **SlowAPI** to rate-limit users to 5 requests per minute, preventing system overload and protecting API resources.

---

## 💻 Local Installation (For Developers)

### Prerequisites
* Python 3.9+
* Node.js 18+

### Step-by-Step Setup

1. **Clone the Repository**:
   ```bash
   git clone https://github.com/Krishnasproject/Resume-Fit-AI.git
   cd Resume-Fit-AI
   ```

2. **Backend Setup**:
   ```bash
   cd backend
   python -m venv venv
   # Activate virtual environment:
   # On Windows:
   .\venv\Scripts\activate
   # On macOS/Linux:
   source venv/bin/activate

   # Install packages:
   pip install -r requirements.txt

   # Create environment file:
   cp .env.example .env
   # Add your GEMINI_API_KEY inside the .env file

   # Start server:
   uvicorn app.main:app --reload
   ```
   The backend will be live at `http://localhost:8000`.

3. **Frontend Setup**:
   ```bash
   # Open a new terminal from the project root
   cd frontend
   npm install
   npm run dev
   ```
   The frontend will be live at `http://localhost:5173`.

---

## 🧪 Running Tests
To run automated test suites for the backend parser and API routes:
```bash
cd backend
pytest
```
