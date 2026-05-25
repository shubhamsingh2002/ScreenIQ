from django.test import TestCase
from django.contrib.auth.models import User
from rest_framework.test import APIClient
from rest_framework import status
from .models import Application
from .utils import normalize_score

class ScreenIQTests(TestCase):
    def setUp(self):
        self.client = APIClient()
        self.user1 = User.objects.create_user(username='user1', password='password123')
        self.user2 = User.objects.create_user(username='user2', password='password123')
        
        # Create applications for user 1 and user 2
        Application.objects.create(
            candidate_name='Candidate A',
            job_description='Dev',
            resume='Python',
            ai_score=8,
            created_by=self.user1
        )
        Application.objects.create(
            candidate_name='Candidate B',
            job_description='QA',
            resume='Testing',
            ai_score=5,
            created_by=self.user2
        )

    def test_application_list_security(self):
        """
        Task A-3: Test that users can only see applications they created.
        """
        self.client.force_authenticate(user=self.user1)
        response = self.client.get('/api/applications/')
        
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        # Assuming pagination is active, the results are in response.data['results']
        results = response.data.get('results', response.data)
        self.assertEqual(len(results), 1)
        self.assertEqual(results[0]['candidate_name'], 'Candidate A')

    def test_normalize_score(self):
        """
        Task B-3: Test the AI output normalization logic (decimals, words, etc.)
        """
        self.assertEqual(normalize_score("7.3"), 7)
        self.assertEqual(normalize_score("Seven"), 7)
        self.assertEqual(normalize_score("SCORE: 8.8"), 9) # Rounds up
        self.assertEqual(normalize_score("Nine"), 9)
        self.assertEqual(normalize_score("invalid string"), None)

    def test_unauthenticated_access_denied(self):
        """
        Test that unauthenticated users cannot access the screening endpoint.
        """
        response = self.client.post('/api/applications/screen/', {
            'job_description': 'Test',
            'resume': 'Test'
        })
        self.assertEqual(response.status_code, status.HTTP_401_UNAUTHORIZED)
