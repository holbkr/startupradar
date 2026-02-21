from django.urls import path
from . import views

urlpatterns = [
    path('predict-success/', views.StartupSuccessPredictionView.as_view(), name='ai-predict-success'),
    path('recommend-investment/', views.InvestmentRecommendationView.as_view(), name='ai-recommend-investment'),
    path('similar-startups/', views.SimilarStartupsView.as_view(), name='ai-similar-startups'),
    path('kpi-anomalies/', views.KPIAnomalyView.as_view(), name='ai-kpi-anomalies'),
    path('score-application/', views.ApplicationScorerView.as_view(), name='ai-score-application'),
    path('rank-candidates/', views.CandidateRankerView.as_view(), name='ai-rank-candidates'),
    path('estimate-valuation/', views.ValuationEstimateView.as_view(), name='ai-estimate-valuation'),
    path('assess-risk/', views.RiskAssessmentView.as_view(), name='ai-assess-risk'),
    path('ecosystem-health/', views.EcosystemHealthView.as_view(), name='ai-ecosystem-health'),
    path('summarise/', views.TextSummariserView.as_view(), name='ai-summarise'),
    path('generate-pitch/', views.StartupPitchView.as_view(), name='ai-generate-pitch'),
    path('feedback-sentiment/', views.FeedbackSentimentView.as_view(), name='ai-feedback-sentiment'),
]
