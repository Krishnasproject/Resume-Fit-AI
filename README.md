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

## 🌐 Production Deployment Guide

To deploy this project to the internet so anyone can use it, follow these steps:

### 1. Deploy the Backend (API Server)
We recommend deploying the Python backend to **Render** or **Railway**. Here is how to deploy it to **Render**:

1. **Sign Up**: Go to [Render](https://render.com/) and create a free account.
2. **Create Web Service**: Click **New +** and select **Web Service**.
3. **Connect Repository**: Connect your GitHub repository (or choose a public repository URL: `https://github.com/Krishnasproject/Resume-Fit-AI.git`).
4. **Configure Settings**:
   - **Name**: `resumefit-backend`
   - **Language**: `Python`
   - **Build Command**: `pip install -r backend/requirements.txt`
   - **Start Command**: `uvicorn backend.app.main:app --host 0.0.0.0 --port $PORT` (Wait, since we are inside the root folder, the import inside `main.py` is `from app.services...`. So we should set the working directory to `backend` or use python path. Render allows setting the **Root Directory** to `backend`. Let's configure **Root Directory** as `backend`. Then:
     - **Build Command**: `pip install -r requirements.txt`
     - **Start Command**: `uvicorn app.main:app --host 0.0.0.0 --port $PORT`
5. **Add Environment Variables**:
   Under **Environment Variables**, click **Add Environment Variable** and add:
   - `GEMINI_API_KEY`: Your Gemini API Key from Google AI Studio.
   - `PORT`: `10000` (Render sets this automatically, but you can configure it explicitly).
6. **Deploy**: Click **Create Web Service**. Render will build and deploy your backend. Copy your service's URL (e.g., `https://resumefit-backend.onrender.com`).

---

### 2. Deploy the Frontend (Web Page)
We recommend deploying the React frontend to **Vercel** or **Netlify**. Here is how to deploy it to **Vercel**:

1. **Sign Up**: Go to [Vercel](https://vercel.com/) and connect your GitHub account.
2. **Import Project**: Click **Add New** -> **Project** and import your repository.
3. **Configure Framework and Directory**:
   - Vercel will automatically detect Vite.
   - Set **Root Directory** to `frontend`.
4. **Set Environment Variables**:
   Add a new environment variable:
   - **Key**: `VITE_API_URL`
   - **Value**: `https://resumefit-backend.onrender.com/api/analyze` (replace with your actual Render backend URL followed by `/api/analyze`).
5. **Deploy**: Click **Deploy**. Vercel will compile your React site and give you a live public link!

> [!NOTE]
> Make sure to update the `origins` list in `backend/app/main.py` (CORS settings) to include your live Vercel URL, ensuring the backend accepts requests coming from your frontend website.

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
