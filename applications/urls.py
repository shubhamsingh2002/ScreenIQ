from django.urls import path
from .views import ScreenCandidateView, ApplicationListView

urlpatterns = [
    path('screen/', ScreenCandidateView.as_view(), name='screen_candidate'),
    path('', ApplicationListView.as_view(), name='application_list'),
]
