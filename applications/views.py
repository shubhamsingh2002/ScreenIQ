import os
import json
import traceback
from django.http import StreamingHttpResponse
from rest_framework.views import APIView
from rest_framework.generics import ListAPIView
from rest_framework.response import Response
from rest_framework import status
from rest_framework.permissions import IsAuthenticated
from rest_framework.pagination import PageNumberPagination
from .models import Application
from .serializers import ApplicationSerializer
from .utils import parse_ai_response
from rest_framework.parsers import MultiPartParser, FormParser, JSONParser
import PyPDF2
from google import genai
from google.genai import types

class ApplicationPagination(PageNumberPagination):
    page_size = 50

class ApplicationListView(ListAPIView):
    permission_classes = [IsAuthenticated]
    serializer_class = ApplicationSerializer
    pagination_class = ApplicationPagination

    def get_queryset(self):
        # Security Fix A-3: Only return applications created by the user
        return Application.objects.filter(created_by=self.request.user).order_by('-created_at')

class ScreenCandidateView(APIView):
    # A-1 Fix: Missing Authentication Enforcement added to prevent unauthenticated access
    permission_classes = [IsAuthenticated]
    parser_classes = [MultiPartParser, FormParser, JSONParser]

    def post(self, request):
        # A-1 Fix: Unsafe Data Access - using .get() instead of direct index access to prevent KeyErrors
        candidate_name = request.data.get('candidate_name', 'Unknown')
        job_desc = request.data.get('job_description', '')
        
        resume_text = request.data.get('resume', '')
        
        # Check if a PDF file was uploaded
        resume_file = request.FILES.get('resume_file')
        if resume_file:
            try:
                pdf_reader = PyPDF2.PdfReader(resume_file)
                extracted_text = ""
                for page in pdf_reader.pages:
                    extracted_text += page.extract_text() + "\n"
                if extracted_text.strip():
                    resume_text = extracted_text
            except Exception as e:
                return Response({"error": f"Failed to parse PDF: {str(e)}"}, status=status.HTTP_400_BAD_REQUEST)

        if not job_desc or not resume_text:
            # A-1 Fix: Added validation to gracefully handle missing required data
            return Response({"error": "job_description and resume (text or PDF file) are required"}, status=status.HTTP_400_BAD_REQUEST)

        def event_stream():
            try:
                # A-1 Fix: Outdated AI API Syntax - Replaced old openai call with google-genai client
                client = genai.Client(api_key=os.environ.get("OPENAI_API_KEY"))
                
                # A-2: AI Prompt Design
                prompt = f"""
You are an expert HR AI assistant evaluating a candidate.
Evaluate the candidate's resume against the job description.
You MUST format your exact response like this:

SCORE: [Your score out of 10]
REASONS:
- [Concise reason 1]
- [Concise reason 2]
- [Concise reason 3]

Job Description:
{job_desc}

Resume:
{resume_text}
"""
                response_stream = client.models.generate_content_stream(
                    model="gemini-3.5-flash",
                    contents=prompt,
                    config=types.GenerateContentConfig(
                        system_instruction="You strictly follow formatting rules."
                    )
                )

                full_response = ""
                for chunk in response_stream:
                    if chunk.text:
                        content = chunk.text
                        full_response += content
                        # SSE format
                        yield f"data: {json.dumps({'content': content})}\n\n"

                # Stream complete. Parse and save.
                score, reasons = parse_ai_response(full_response)
                
                Application.objects.create(
                    candidate_name=candidate_name,
                    job_description=job_desc,
                    resume=resume_text,
                    ai_score=score,
                    reasons=reasons,
                    created_by=request.user
                )

                # A-1 Fix: Incorrect HTTP Status - Normally we'd return 201 Created here, 
                # but because we implemented Streaming (Task C-1), we yield a DONE event instead.
                yield f"data: [DONE]\n\n"

            except Exception as e:
                print(f"GenAI error: {traceback.format_exc()}")
                yield f"data: {json.dumps({'error': str(e)})}\n\n"

        return StreamingHttpResponse(event_stream(), content_type='text/event-stream')
