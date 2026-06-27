import json
import logging
from typing import List
from pydantic import BaseModel, Field
from google import genai
from google.genai import types
from google.genai.errors import APIError

from app.config import settings

# Configure logging
logger = logging.getLogger(__name__)

class CategoryScore(BaseModel):
    name: str = Field(description="Name of the category. Must be one of: 'Keyword & Skill Match', 'Impact & Metrics', 'Structure & ATS-Parseability', or 'Section Completeness & Relevance'.")
    score: int = Field(description="Score out of 25. Must be an integer between 0 and 25 inclusive.")
    max: int = Field(default=25, description="Maximum score for the category (always 25).")
    explanation: str = Field(description="Detailed explanation of the rating and rationale for this category.")

class ATSAnalysisResponse(BaseModel):
    overall_score: int = Field(description="Overall sum of all category scores. Must be between 0 and 100.")
    categories: List[CategoryScore] = Field(description="List of the 4 category evaluations.")
    missing_keywords: List[str] = Field(description="Keywords, skills, or tools found in the job description that are missing or underrepresented in the resume.")
    weaknesses: List[str] = Field(description="Key weaknesses or structural/content issues identified in the resume.")
    improvement_suggestions: List[str] = Field(description="Concrete, actionable suggestions to improve the resume match score.")


class GeminiAnalysisError(Exception):
    """Custom exception for Gemini API errors or malformed results."""
    pass


SYSTEM_PROMPT = """You are an expert Applicant Tracking System (ATS) specialist and professional resume reviewer. Your task is to analyze the provided resume text against the target job description (JD) using a strict, rubric-based evaluation.

Analyze the documents carefully and output a structured JSON response. Do not invent your own categories, scores, or structure.

Evaluate the resume across exactly these four categories (each out of 25 points, summing to the overall_score out of 100):
1. Keyword & Skill Match (0-25): Percentage of JD's key skills, tools, and experience requirements present in the resume. Identify matched and missing keywords.
2. Impact & Metrics (0-25): Assess if bullet points showcase measurable impact (e.g. percentages, dollars, time saved, scale) rather than just listing vague duties or tasks.
3. Structure & ATS-Parseability (0-25): Evaluate formatting factors that can break ATS parsers (e.g. multi-column layouts, text in tables, non-standard section headers, unusual symbols/fonts). Based on text layout and header presence, flag potential parsing issues.
4. Section Completeness & Relevance (0-25): Verify that standard sections (Summary/Profile, Experience, Education, Skills) are present and tailored/relevant to the target job description.

Scoring Rules:
- Scores must be objective and realistic. Be critical—do not give a perfect 25/25 unless the category is flawless.
- The overall_score must be the exact sum of all 4 category scores.
- All JSON keys must conform strictly to the requested schema.
"""


def analyze_resume_against_jd(resume_text: str, jd_text: str) -> ATSAnalysisResponse:
    """
    Sends the resume and job description to Gemini for structured ATS analysis.
    Uses google-genai SDK, schema enforcement, and implements a 1-retry fallback.
    """
    # Initialize the client. We pass the API key from settings.
    # Note: google-genai client handles API key from GEMINI_API_KEY environment variable by default,
    # but passing it explicitly ensures settings validation is respected.
    try:
        client = genai.Client(api_key=settings.gemini_api_key)
    except Exception as e:
        logger.error(f"Failed to initialize Gemini Client: {e}")
        raise GeminiAnalysisError("Gemini API client initialization failed. Please check the API key configuration.")

    user_content = f"""RESUME TEXT:
---
{resume_text}
---

JOB DESCRIPTION TEXT:
---
{jd_text}
---
"""

    max_attempts = 2
    for attempt in range(1, max_attempts + 1):
        try:
            logger.info(f"Attempting Gemini ATS analysis (attempt {attempt}/{max_attempts})...")
            
            # Call the model. We use gemini-2.5-flash as it is fast, highly accurate, and supports structured JSON outputs with schemas.
            response = client.models.generate_content(
                model='gemini-2.5-flash',
                contents=user_content,
                config=types.GenerateContentConfig(
                    system_instruction=SYSTEM_PROMPT,
                    response_mime_type="application/json",
                    response_schema=ATSAnalysisResponse,
                    temperature=0.1,  # Low temperature for deterministic, consistent scores
                )
            )

            # Response text contains the JSON string
            json_text = response.text
            if not json_text:
                raise GeminiAnalysisError("Received empty response from Gemini.")

            # Validate it is parseable JSON and conforms to our Pydantic model
            # Even though response_schema guarantees schema adherence, we still validate at the runtime/code level
            data = json.loads(json_text)
            parsed_response = ATSAnalysisResponse.model_validate(data)

            # Extra assertion to check if overall_score matches the sum of category scores
            sum_scores = sum(c.score for c in parsed_response.categories)
            if parsed_response.overall_score != sum_scores:
                logger.warning(
                    f"Gemini output overall_score ({parsed_response.overall_score}) does not match "
                    f"sum of categories ({sum_scores}). Adjusting overall_score to match sum."
                )
                parsed_response.overall_score = sum_scores

            logger.info("Successfully analyzed resume and parsed structured output.")
            return parsed_response

        except (APIError, json.JSONDecodeError, Exception) as e:
            logger.error(f"Attempt {attempt} failed: {str(e)}")
            if attempt == max_attempts:
                # If we've exhausted all attempts, raise GeminiAnalysisError
                raise GeminiAnalysisError(
                    f"Gemini API analysis failed after {max_attempts} attempts. Error: {str(e)}"
                )
            logger.info("Retrying Gemini API call...")
