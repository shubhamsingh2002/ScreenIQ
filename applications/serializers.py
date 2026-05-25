from rest_framework import serializers
from .models import Application

class ApplicationSerializer(serializers.ModelSerializer):
    class Meta:
        model = Application
        fields = ['id', 'candidate_name', 'job_description', 'resume', 'ai_score', 'reasons', 'created_by', 'created_at']
        read_only_fields = ['ai_score', 'reasons', 'created_by', 'created_at']
