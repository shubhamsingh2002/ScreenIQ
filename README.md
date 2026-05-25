# ScreenIQ - AI-Powered Candidate Screener

ScreenIQ is a full-stack internal tool that helps HR teams screen job applicants using AI. It uses Django + Django REST Framework on the backend, and Next.js (TailwindCSS) on the frontend.

## Setup Instructions

### Backend (Django)

1. Clone & Virtual Environment:
   bash
   python -m venv venv
   source venv/Scripts/activate # On Windows
2. Install Dependencies:
   `bash
pip install -r requirements.txt   
`
3. Environment Variables:
   Copy `.env.example` to `.env` and fill in your PostgreSQL credentials and `OPENAI_API_KEY`.
4. Database Migration & Run Server:
   bash
   python manage.py makemigrations
   python manage.py migrate
   python manage.py createsuperuser # Create an admin account to login
   python manage.py runserver

### Frontend (Next.js)

1. Navigate & Install:
   bash
   cd frontend
   npm install
2. Run Development Server:
   bash
   npm run dev

---

## Bugs Fixed (Task A-1)

1. Safe Data Handling:  
   The old code directly checked `job_description`, which could crash the server if the field was missing.  
   Fix: Added safe checking and proper validation to return a `400 Bad Request` error instead of crashing.

2. Updated AI Integration:  
   The old AI API method was outdated.  
   Fix: Updated the project to use the latest `google-genai` SDK with the `gemini-3.5-flash` model and added error handling using `try/except`.

3. Authentication Protection:  
   The API was using `request.user` without checking if the user was logged in.  
   Fix: Added `IsAuthenticated` permission so only logged-in users can access the API.

4. Response Handling Improvement:  
   The API originally returned a normal `200 OK` response after creating data.  
   Fix: Implemented `StreamingHttpResponse` with Server-Sent Events for real-time streaming responses.

## AI Prompt Quality & Reasoning (Task A-2)

### Design Decisions

The old prompt only asked the AI to “Score this resume from 1-10”, which gave inconsistent and unstructured responses.

### Fix

The prompt was improved to return a proper structured format using:

- `SCORE:`
- `REASONS:`

with bullet points for clear output.

### Why?

A fixed response format makes it easier for the backend to read and process AI responses safely during streaming. It also avoids complex JSON parsing issues.

The AI was also instructed to behave like an HR expert and follow strict formatting rules for more accurate and consistent results.

## Security Vulnerability Detect & Fix (Task A-3)

### Problem

The old code was returning all application records using:

python
Application.objects.all()

Fix:- Application.objects.filter(created_by=self.request.user)

Why?

Now users can only view the applications they created themselves. This improves data privacy and prevents unauthorized access to other users’ records.

## TASK B-1 Screening Form — /screen

What was done:
Built the `/screen` page in Next.js containing:

- A textarea for the Job Description.
- A textarea (and PDF upload support) for the Candidate Resume.
- A Submit button that posts to the Django API and streams back the AI score and reasons progressively.

State Management Approach:
I used React Context + Local State.
_Why?_ For a lightweight application, libraries like Redux or Zustand are overkill. The Auth Context perfectly handles passing the JWT token globally, while component-level state (`useState`) easily manages form inputs, loading states, and the streaming string buffer without unnecessary overhead.

## TASK B-2 Applications Dashboard — /dashboard

What was done:
Built the `/dashboard` page in Next.js showing a table of past screenings.

- Includes Candidate Name, AI Score, and Date Screened.
- AI Scores are colour-coded (Red < 5, Amber 5-7, Green > 7).
- A "View Details" modal displays the full reasons, job description, and resume.

Pagination Tradeoff:
I chose Server-Side Pagination via Django REST Framework (`PageNumberPagination`) over Virtual Scrolling.
_Why?_ While virtual scrolling is great for continuous feeds (like social media), HR dashboards require precise sorting, filtering, and data stability. Server-side pagination drastically reduces the initial data payload when dealing with 500+ rows, protecting the browser's memory and speeding up database queries.

## TASK B-3 Edge Case — Inconsistent AI Output

Where it's handled: The normalisation is handled on the Backend (inside a custom `normalize_score` utility function).
Why? It is crucial that the database stores a clean integer (`ai_score = models.IntegerField()`) so that the frontend table can sort and filter by score efficiently. If we relied on the frontend to parse "Seven" or "7.3", the database would need to store messy strings, breaking analytics and sorting. The backend safely uses regex and mapping to extract digits and convert words before saving.

## TASK C-1 Stream the AI Response

What was done:
The AI output is streamed progressively to the frontend so the score and bullet points appear as they are generated.

Approach Chosen:
I used Server-Sent Events (SSE) via Django's `StreamingHttpResponse`.
_Why?_ This keeps the OpenAI API key safely on the backend, while instantly pushing text chunks to the Next.js client as they are generated. It provides a highly responsive typing effect without the heavy infrastructure complexity of WebSockets (Django Channels) which is overkill for a one-way text stream.

## TASK C-2 Bias Detection & Fairness

How would you detect whether this bias is present?
To detect if the AI is biased based on names, locations, or universities, we can perform "Counterfactual Testing" (or A/B auditing). We take a single resume and generate multiple versions where only the demographic indicators (e.g., changing "John Smith" to "Jamal Washington", or "Harvard" to "Community College") are swapped. We then feed these variants through the AI API. If the scores vary significantly based purely on these demographic changes, the model is exhibiting bias.

What steps would you take to reduce it?

1. Resume Anonymization (Redaction): Before sending the resume to the AI, use a fast NLP library (like spaCy) to redact personally identifiable information (PII). We replace names, locations, and university names with generic tokens like `[CANDIDATE_NAME]`, `[CITY]`, and `[UNIVERSITY]`.
2. Strict Prompt Engineering: Explicitly instruct the AI in the system prompt: "Evaluate candidates strictly on skills and experience matching the job description. Do not let names, locations, or educational institutions influence the score."
3. Continuous Auditing: Keep a human-in-the-loop dashboard that compares AI scores with final HR decisions to identify and correct systematic under-scoring of specific minority groups over time.

## Recent Updates

- Generated a `requirements.txt` file from the virtual environment to ensure all dependencies are documented.

## Tests (Submission Requirement)

I implemented 3 critical tests in `applications/tests.py` using Django's `TestCase`:

1. **`test_application_list_security`**: Verifies Task A-3 by asserting that a logged-in user can only retrieve their own applications. This is the most critical test for data privacy.
2. **`test_normalize_score`**: Verifies Task B-3 by testing the utility function against decimals (`7.3`), words (`"Seven"`), and noise (`"SCORE: 8.8"`). This ensures our edge-case handling is robust and won't crash the database insert.
3. **`test_unauthenticated_access_denied`**: Verifies the A-1 fix by asserting that a `POST` request to the screening endpoint without authentication returns a `401 Unauthorized`.
