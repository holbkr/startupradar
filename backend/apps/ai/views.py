from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework.permissions import IsAuthenticated
from rest_framework import status
from drf_spectacular.utils import extend_schema, OpenApiParameter

from apps.startups.models import Startup
from apps.hiring.models import JobPosting
from apps.programs.models import Application
from apps.feedback.models import Feedback

from . import engine
from .serializers import (
    StartupIdSerializer, TextInputSerializer,
    JobIdSerializer, ApplicationIdSerializer,
    FeedbackIdSerializer,
)


class StartupSuccessPredictionView(APIView):
    permission_classes = [IsAuthenticated]

    @extend_schema(tags=['AI'], parameters=[OpenApiParameter('startup_id', str, required=True)])
    def get(self, request):
        sid = request.query_params.get('startup_id')
        try:
            startup = Startup.objects.get(id=sid)
        except Startup.DoesNotExist:
            return Response({'error': 'Startup not found'}, status=404)
        return Response(engine.predict_startup_success(startup))


class InvestmentRecommendationView(APIView):
    permission_classes = [IsAuthenticated]

    @extend_schema(tags=['AI'], parameters=[OpenApiParameter('startup_id', str, required=True)])
    def get(self, request):
        sid = request.query_params.get('startup_id')
        try:
            startup = Startup.objects.get(id=sid)
        except Startup.DoesNotExist:
            return Response({'error': 'Startup not found'}, status=404)
        return Response(engine.recommend_investment_amount(startup))


class SimilarStartupsView(APIView):
    permission_classes = [IsAuthenticated]

    @extend_schema(tags=['AI'], parameters=[
        OpenApiParameter('startup_id', str, required=True),
        OpenApiParameter('limit', int, required=False),
    ])
    def get(self, request):
        sid = request.query_params.get('startup_id')
        limit = int(request.query_params.get('limit', 5))
        try:
            startup = Startup.objects.get(id=sid)
        except Startup.DoesNotExist:
            return Response({'error': 'Startup not found'}, status=404)
        return Response(engine.find_similar_startups(startup, limit))


class KPIAnomalyView(APIView):
    permission_classes = [IsAuthenticated]

    @extend_schema(tags=['AI'])
    def get(self, request):
        tenant = request.user.tenant if request.user.role != 'PLATFORM_ADMIN' else None
        return Response(engine.detect_kpi_anomalies(tenant))


class ApplicationScorerView(APIView):
    permission_classes = [IsAuthenticated]

    @extend_schema(tags=['AI'], parameters=[OpenApiParameter('application_id', str, required=True)])
    def get(self, request):
        aid = request.query_params.get('application_id')
        try:
            app = Application.objects.select_related('startup').get(id=aid)
        except Application.DoesNotExist:
            return Response({'error': 'Application not found'}, status=404)
        return Response(engine.score_application(app))


class CandidateRankerView(APIView):
    permission_classes = [IsAuthenticated]

    @extend_schema(tags=['AI'], parameters=[OpenApiParameter('job_id', str, required=True)])
    def get(self, request):
        jid = request.query_params.get('job_id')
        try:
            job = JobPosting.objects.get(id=jid)
        except JobPosting.DoesNotExist:
            return Response({'error': 'Job not found'}, status=404)
        return Response(engine.rank_candidates(job))


class ValuationEstimateView(APIView):
    permission_classes = [IsAuthenticated]

    @extend_schema(tags=['AI'], parameters=[OpenApiParameter('startup_id', str, required=True)])
    def get(self, request):
        sid = request.query_params.get('startup_id')
        try:
            startup = Startup.objects.get(id=sid)
        except Startup.DoesNotExist:
            return Response({'error': 'Startup not found'}, status=404)
        return Response(engine.estimate_valuation(startup))


class RiskAssessmentView(APIView):
    permission_classes = [IsAuthenticated]

    @extend_schema(tags=['AI'], parameters=[OpenApiParameter('startup_id', str, required=True)])
    def get(self, request):
        sid = request.query_params.get('startup_id')
        try:
            startup = Startup.objects.get(id=sid)
        except Startup.DoesNotExist:
            return Response({'error': 'Startup not found'}, status=404)
        return Response(engine.assess_risk(startup))


class EcosystemHealthView(APIView):
    permission_classes = [IsAuthenticated]

    @extend_schema(tags=['AI'])
    def get(self, request):
        tenant = request.user.tenant if request.user.role != 'PLATFORM_ADMIN' else None
        return Response(engine.compute_ecosystem_health(tenant))


class TextSummariserView(APIView):
    permission_classes = [IsAuthenticated]

    @extend_schema(tags=['AI'], request=TextInputSerializer)
    def post(self, request):
        ser = TextInputSerializer(data=request.data)
        ser.is_valid(raise_exception=True)
        return Response(engine.summarise_with_gemini(
            ser.validated_data['text'],
            ser.validated_data.get('max_length', 150),
        ))


class StartupPitchView(APIView):
    permission_classes = [IsAuthenticated]

    @extend_schema(tags=['AI'], parameters=[OpenApiParameter('startup_id', str, required=True)])
    def get(self, request):
        sid = request.query_params.get('startup_id')
        try:
            startup = Startup.objects.get(id=sid)
        except Startup.DoesNotExist:
            return Response({'error': 'Startup not found'}, status=404)
        return Response(engine.generate_startup_pitch(startup))


class FeedbackSentimentView(APIView):
    permission_classes = [IsAuthenticated]

    @extend_schema(tags=['AI'], parameters=[OpenApiParameter('feedback_id', str, required=True)])
    def get(self, request):
        fid = request.query_params.get('feedback_id')
        try:
            fb = Feedback.objects.get(id=fid)
        except Feedback.DoesNotExist:
            return Response({'error': 'Feedback not found'}, status=404)
        return Response(engine.analyse_feedback_sentiment(fb))
