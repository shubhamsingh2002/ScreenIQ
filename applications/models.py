from django.db import models
from django.contrib.auth.models import User

class Application(models.Model):
    candidate_name = models.CharField(max_length=255, blank=True, null=True)
    job_description = models.TextField()
    resume = models.TextField()
    ai_score = models.IntegerField(blank=True, null=True)
    reasons = models.JSONField(default=list, blank=True)
    created_by = models.ForeignKey(User, on_delete=models.CASCADE)
    created_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return f"Application by {self.created_by.username} - Score: {self.ai_score}"
