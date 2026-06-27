import io
import pytest
from fastapi.testclient import TestClient
from unittest.mock import patch, MagicMock

# Set placeholder GEMINI_API_KEY for tests before importing the app
import os
os.environ["GEMINI_API_KEY"] = "mock_api_key_for_testing"

from app.main import app
from app.services.ats_analysis import ATSAnalysisResponse, CategoryScore

client = TestClient(app)

# Helper to generate dummy PDF bytes (a minimal valid PDF signature)
# pdfplumber might fail on completely garbage bytes, so we can mock the parser function
DUMMY_PDF_BYTES = b"%PDF-1.4\n1 0 obj\n<<\n/Type /Catalog\n/Pages 2 0 R\n>>\nendobj\n"

@pytest.fixture
def mock_pdf_parser():
    """Mock the PDF text extractor to return a fixed string."""
    with patch("app.main.extract_text_from_pdf") as mock:
        mock.return_value = "This is a resume text containing Python, FastAPI, and Git experience."
        yield mock

@pytest.fixture
def mock_gemini_analysis():
    """Mock the Gemini analysis service."""
    mock_response = ATSAnalysisResponse(
        overall_score=80,
        categories=[
            CategoryScore(name="Keyword & Skill Match", score=20, max=25, explanation="Good skills"),
            CategoryScore(name="Impact & Metrics", score=20, max=25, explanation="Good metrics"),
            CategoryScore(name="Structure & ATS-Parseability", score=20, max=25, explanation="Good format"),
            CategoryScore(name="Section Completeness & Relevance", score=20, max=25, explanation="Complete sections"),
        ],
        missing_keywords=["Docker", "Kubernetes"],
        weaknesses=["Need more Docker experience"],
        improvement_suggestions=["Add Docker project"]
    )
    with patch("app.main.analyze_resume_against_jd") as mock:
        mock.return_value = mock_response
        yield mock

def test_health_check():
    """Test health check route."""
    response = client.get("/api/health")
    assert response.status_code == 200
    assert response.json() == {"status": "healthy", "service": "ResumeFit AI API"}

def test_analyze_invalid_file_type():
    """Test that non-PDF files are rejected."""
    files = {"resume": ("resume.txt", b"some text file content", "text/plain")}
    data = {"job_description": "A long job description that needs to be at least one hundred characters long to pass validation rules."}
    
    response = client.post("/api/analyze", files=files, data=data)
    assert response.status_code == 400
    assert "Only PDF files are supported" in response.json()["detail"]

def test_analyze_short_jd(mock_pdf_parser):
    """Test that short job descriptions are rejected."""
    files = {"resume": ("resume.pdf", DUMMY_PDF_BYTES, "application/pdf")}
    data = {"job_description": "Short description"}
    
    response = client.post("/api/analyze", files=files, data=data)
    assert response.status_code == 400
    assert "job description is too short" in response.json()["detail"]

def test_analyze_successful_flow(mock_pdf_parser, mock_gemini_analysis):
    """Test the complete analysis flow with valid PDF and JD."""
    files = {"resume": ("resume.pdf", DUMMY_PDF_BYTES, "application/pdf")}
    data = {
        "job_description": (
            "We are looking for a Python Backend Developer with experience in FastAPI and Git. "
            "The candidate should know how to write clean code and build highly-scalable APIs."
        )
    }
    
    response = client.post("/api/analyze", files=files, data=data)
    assert response.status_code == 200
    
    res_data = response.json()
    assert res_data["overall_score"] == 80
    assert len(res_data["categories"]) == 4
    assert res_data["missing_keywords"] == ["Docker", "Kubernetes"]
    
    # Verify our mocks were called
    mock_pdf_parser.assert_called_once()
    mock_gemini_analysis.assert_called_once_with(
        "This is a resume text containing Python, FastAPI, and Git experience.",
        data["job_description"].strip()
    )

def test_analyze_parser_error():
    """Test handling of PDF extraction failure (scanned PDF)."""
    with patch("app.main.extract_text_from_pdf") as mock_extract:
        from app.services.pdf_parser import PDFParsingError
        mock_extract.side_effect = PDFParsingError("Could not extract any text from the PDF. The file might be scanned.")
        
        files = {"resume": ("resume.pdf", DUMMY_PDF_BYTES, "application/pdf")}
        data = {"job_description": "A long job description that needs to be at least one hundred characters long to pass validation rules." * 2}
        
        response = client.post("/api/analyze", files=files, data=data)
        assert response.status_code == 400
        assert "Could not extract any text" in response.json()["detail"]

def test_analyze_rate_limiting(mock_pdf_parser, mock_gemini_analysis):
    """Test that rate limiting triggers after 5 requests."""
    # Note: app has a limit of 5 per minute per IP.
    # In tests, we reuse the same client.
    # Let's perform 5 successful requests
    files = {"resume": ("resume.pdf", DUMMY_PDF_BYTES, "application/pdf")}
    data = {"job_description": "A long job description that needs to be at least one hundred characters long to pass validation rules." * 2}
    
    # We clear the limiter state if needed, but since we start fresh, we can just run 5 calls
    # Call 1-5 should succeed
    for _ in range(5):
        response = client.post("/api/analyze", files=files, data=data)
        # Note: some requests might fail if rate limit is shared across test files, but here it's isolated.
        # Let's check status code is either 200 (allowed) or 429 (already hit).
        # We want to confirm we see a 429 eventually.
        if response.status_code == 429:
            break
    
    # The 6th request MUST trigger a 429
    response = client.post("/api/analyze", files=files, data=data)
    assert response.status_code == 429
    assert "Too many requests" in response.json()["detail"]


def test_root():
    """Test root route returns welcome message and healthy status."""
    response = client.get("/")
    assert response.status_code == 200
    res_data = response.json()
    assert "Welcome to ResumeFit AI API" in res_data["message"]
    assert res_data["status"] == "healthy"

