import logging
from fastapi import FastAPI, File, UploadFile, Form, Request, HTTPException, status
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from slowapi import Limiter
from slowapi.util import get_remote_address
from slowapi.errors import RateLimitExceeded

from app.services.pdf_parser import extract_text_from_pdf, PDFParsingError
from app.services.ats_analysis import analyze_resume_against_jd, GeminiAnalysisError

# Set up logging
logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s - %(name)s - %(levelname)s - %(message)s"
)
logger = logging.getLogger(__name__)

# Initialize rate limiter
limiter = Limiter(key_func=get_remote_address)
app = FastAPI(
    title="ResumeFit AI API",
    description="Backend API for Resume-to-JD ATS Analyzer",
    version="1.0.0"
)
app.state.limiter = limiter

# Custom rate limit exceeded handler
@app.exception_handler(RateLimitExceeded)
async def custom_rate_limit_handler(request: Request, exc: RateLimitExceeded):
    logger.warning(f"Rate limit exceeded by IP: {request.client.host if request.client else 'unknown'}")
    return JSONResponse(
        status_code=status.HTTP_429_TOO_MANY_REQUESTS,
        content={"detail": "Too many requests. You can perform at most 5 resume analyses per minute."}
    )

# Configure CORS
# Loaded dynamically from settings (defaults to localhost URLs)
from app.config import settings
# Split, trim whitespace, and remove trailing slashes for correct CORS matching
origins = [origin.strip().rstrip("/") for origin in settings.allowed_origins.split(",") if origin.strip()]

app.add_middleware(
    CORSMiddleware,
    allow_origins=origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

@app.get("/")
async def root():
    """Root endpoint returning API status."""
    return {
        "message": "Welcome to ResumeFit AI API",
        "status": "healthy",
        "docs_url": "/docs",
        "health_check_url": "/api/health"
    }

@app.get("/api/health")
async def health_check():
    """Simple health check endpoint."""
    return {"status": "healthy", "service": "ResumeFit AI API"}

@app.post("/api/analyze")
@limiter.limit("5/minute")
async def analyze_resume(
    request: Request,
    resume: UploadFile = File(..., description="Resume PDF file"),
    job_description: str = Form(..., description="Target Job Description text")
):
    """
    Endpoint to upload a resume PDF and job description text,
    returning a structured ATS analysis.
    """
    logger.info("Received analysis request")

    # 1. Validate file extension and MIME type
    # Check mime type
    if resume.content_type != "application/pdf":
        # Check filename extension as fallback
        if not resume.filename or not resume.filename.lower().endswith(".pdf"):
            logger.warning(f"Rejected file with type {resume.content_type} / filename {resume.filename}")
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Only PDF files are supported. Please upload a valid PDF document."
            )

    # 2. Validate job description length
    cleaned_jd = job_description.strip()
    if len(cleaned_jd) < 100:
        logger.warning(f"Rejected short job description: {len(cleaned_jd)} characters")
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="The job description is too short (must be at least 100 characters). Please paste a complete job description."
        )

    # 3. Read file bytes
    try:
        pdf_bytes = await resume.read()
        if not pdf_bytes:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="The uploaded PDF file is empty."
            )
    except Exception as e:
        logger.error(f"Failed to read upload file bytes: {e}")
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Failed to read the uploaded file. Please try again."
        )

    # 4. Extract text from PDF
    try:
        resume_text = extract_text_from_pdf(pdf_bytes)
        logger.info(f"Extracted {len(resume_text)} characters from resume PDF")
    except PDFParsingError as e:
        logger.warning(f"PDF parsing failed: {e}")
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=str(e)
        )

    # 5. Run ATS analysis with Gemini
    try:
        analysis_result = analyze_resume_against_jd(resume_text, cleaned_jd)
        return analysis_result
    except GeminiAnalysisError as e:
        logger.error(f"Gemini analysis error: {e}")
        raise HTTPException(
            status_code=status.HTTP_502_BAD_GATEWAY,
            detail=str(e)
        )
    except Exception as e:
        logger.exception("Unexpected error during analysis")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="An unexpected error occurred while analyzing the resume. Please try again."
        )
