import io
import pdfplumber

class PDFParsingError(Exception):
    """Custom exception raised when PDF parsing fails or yields no text."""
    pass

def extract_text_from_pdf(pdf_bytes: bytes) -> str:
    """
    Extracts text from PDF bytes.
    Raises PDFParsingError if the extraction fails or the PDF is empty/scanned.
    """
    try:
        text_content = []
        # Wrap bytes in a file-like object for pdfplumber
        with pdfplumber.open(io.BytesIO(pdf_bytes)) as pdf:
            if not pdf.pages:
                raise PDFParsingError("The uploaded PDF has no pages.")
            
            for i, page in enumerate(pdf.pages):
                page_text = page.extract_text()
                if page_text:
                    text_content.append(page_text)
        
        full_text = "\n".join(text_content).strip()
        
        # Check if the extracted text is empty (could be a scanned image-only PDF)
        if not full_text:
            raise PDFParsingError(
                "Could not extract any text from the PDF. "
                "The file might be scanned, image-only, or password-protected."
            )
            
        return full_text
        
    except PDFParsingError:
        raise
    except Exception as e:
        raise PDFParsingError(f"Error parsing PDF file: {str(e)}")
