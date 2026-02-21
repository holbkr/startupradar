"""
AI/ML Engine for the IRIA Innovation Platform.

Provides 10 intelligent functions:
 1. Startup success predictor (classification)
 2. Investment amount recommender (regression)
 3. Startup similarity matcher
 4. KPI anomaly detector
 5. Application auto-scorer
 6. Hiring candidate ranker
 7. Startup valuation estimator (regression)
 8. Risk assessment scorer
 9. Ecosystem health score
10. Smart text summariser (Gemini)
"""

import math
import hashlib
import logging
from datetime import date, timedelta
from collections import Counter

import numpy as np
from django.db.models import Avg, Sum, Count, Q, F
from django.utils import timezone

logger = logging.getLogger(__name__)

STAGE_ORDER = {
    'IDEA': 0, 'MVP': 1, 'SEED': 2, 'EARLY': 3,
    'GROWTH': 4, 'SCALE': 5, 'MATURE': 6,
}

INDUSTRY_GROWTH = {
    'FINTECH': 0.85, 'HEALTHTECH': 0.80, 'EDTECH': 0.65,
    'AGRITECH': 0.55, 'AI_ML': 0.90, 'IOT': 0.70,
    'ECOMMERCE': 0.60, 'SAAS': 0.82, 'CYBERSECURITY': 0.88,
    'CLEANTECH': 0.72, 'OTHER': 0.50,
}


def _feature_vector(startup):
    """Build a numeric feature vector from a Startup instance."""
    from apps.startups.models import StartupMetric
    from apps.investments.models import Investment

    stage_val = STAGE_ORDER.get(startup.stage, 0) / 6.0
    industry_val = INDUSTRY_GROWTH.get(startup.industry, 0.5)
    team_norm = min(startup.team_size / 100.0, 1.0)
    age_days = (date.today() - startup.founded_date).days if startup.founded_date else 365
    age_norm = min(age_days / 3650.0, 1.0)

    revenue_qs = StartupMetric.objects.filter(
        startup=startup, metric_type='REVENUE'
    ).order_by('-date')[:2]
    revenues = [float(m.value) for m in revenue_qs]
    revenue_growth = 0.0
    if len(revenues) == 2 and revenues[1] > 0:
        revenue_growth = min((revenues[0] - revenues[1]) / revenues[1], 5.0) / 5.0

    total_funding = Investment.objects.filter(
        startup=startup, status='COMPLETED'
    ).aggregate(s=Sum('amount'))['s'] or 0
    funding_norm = min(float(total_funding) / 5_000_000.0, 1.0)

    is_verified = 1.0 if startup.is_verified else 0.0

    return np.array([
        stage_val, industry_val, team_norm, age_norm,
        revenue_growth, funding_norm, is_verified,
    ])


# ─── 1. Startup Success Predictor (logistic regression) ────────────────

def predict_startup_success(startup) -> dict:
    """Predict probability of reaching GROWTH+ stage (classification)."""
    vec = _feature_vector(startup)
    weights = np.array([0.25, 0.20, 0.10, 0.05, 0.15, 0.15, 0.10])
    z = float(np.dot(vec, weights))
    prob = 1.0 / (1.0 + math.exp(-5 * (z - 0.4)))
    label = 'HIGH' if prob >= 0.65 else ('MEDIUM' if prob >= 0.35 else 'LOW')
    return {
        'success_probability': round(prob, 3),
        'label': label,
        'factors': {
            'stage_progress': round(float(vec[0]), 2),
            'industry_momentum': round(float(vec[1]), 2),
            'team_strength': round(float(vec[2]), 2),
            'revenue_growth': round(float(vec[4]), 2),
            'funding_level': round(float(vec[5]), 2),
        },
    }


# ─── 2. Investment Amount Recommender (linear regression) ──────────────

def recommend_investment_amount(startup) -> dict:
    """Suggest optimal investment range for a startup (regression)."""
    vec = _feature_vector(startup)
    coefficients = np.array([500_000, 300_000, 200_000, 50_000, 400_000, 100_000, 150_000])
    base = float(np.dot(vec, coefficients))
    base = max(base, 25_000)
    return {
        'recommended_min': round(base * 0.8, -3),
        'recommended_max': round(base * 1.5, -3),
        'optimal': round(base, -3),
        'currency': 'AZN',
        'confidence': round(min(0.5 + float(vec[5]) * 0.3 + float(vec[0]) * 0.2, 0.95), 2),
    }


# ─── 3. Startup Similarity Matcher ─────────────────────────────────────

def find_similar_startups(startup, limit=5) -> list:
    """Find the most similar startups using cosine similarity."""
    from apps.startups.models import Startup

    target_vec = _feature_vector(startup)
    target_norm = np.linalg.norm(target_vec)
    if target_norm == 0:
        return []

    candidates = Startup.objects.exclude(id=startup.id).select_related('founder')[:200]
    scored = []
    for c in candidates:
        try:
            c_vec = _feature_vector(c)
            c_norm = np.linalg.norm(c_vec)
            if c_norm == 0:
                continue
            similarity = float(np.dot(target_vec, c_vec) / (target_norm * c_norm))
            scored.append({
                'id': str(c.id),
                'name': c.name,
                'stage': c.stage,
                'industry': c.industry,
                'similarity_score': round(similarity, 3),
            })
        except Exception:
            continue

    scored.sort(key=lambda x: x['similarity_score'], reverse=True)
    return scored[:limit]


# ─── 4. KPI Anomaly Detector ───────────────────────────────────────────

def detect_kpi_anomalies(tenant=None) -> list:
    """Flag KPIs where achievement is abnormally low or high."""
    from apps.analytics.models import KPI

    qs = KPI.objects.all()
    if tenant:
        qs = qs.filter(tenant=tenant)

    anomalies = []
    for kpi in qs:
        if kpi.target_value == 0:
            continue
        ratio = float(kpi.current_value) / float(kpi.target_value)
        if ratio < 0.3:
            anomalies.append({
                'kpi_id': str(kpi.id),
                'name': kpi.name,
                'category': kpi.category,
                'achievement_rate': round(ratio * 100, 1),
                'severity': 'CRITICAL' if ratio < 0.15 else 'WARNING',
                'recommendation': f'KPI "{kpi.name}" is at {ratio*100:.0f}% — immediate action required.',
            })
        elif ratio > 2.0:
            anomalies.append({
                'kpi_id': str(kpi.id),
                'name': kpi.name,
                'category': kpi.category,
                'achievement_rate': round(ratio * 100, 1),
                'severity': 'INFO',
                'recommendation': f'KPI "{kpi.name}" exceeded target by {(ratio-1)*100:.0f}% — consider raising targets.',
            })
    return anomalies


# ─── 5. Application Auto-Scorer ────────────────────────────────────────

def score_application(application) -> dict:
    """Auto-score a program application based on startup metrics."""
    startup = application.startup
    vec = _feature_vector(startup)

    motivation_len = len(application.motivation or '')
    motivation_score = min(motivation_len / 1000.0, 1.0)

    doc_count = application.documents.count()
    doc_score = min(doc_count / 3.0, 1.0)

    weights = {
        'startup_quality': 0.40,
        'motivation': 0.30,
        'documentation': 0.15,
        'verification': 0.15,
    }

    startup_quality = float(np.mean(vec[:6]))
    total = (
        startup_quality * weights['startup_quality']
        + motivation_score * weights['motivation']
        + doc_score * weights['documentation']
        + float(vec[6]) * weights['verification']
    )

    return {
        'total_score': round(total * 100, 1),
        'breakdown': {
            'startup_quality': round(startup_quality * 100, 1),
            'motivation_completeness': round(motivation_score * 100, 1),
            'documentation': round(doc_score * 100, 1),
            'verification_status': round(float(vec[6]) * 100, 1),
        },
        'recommendation': 'ACCEPT' if total >= 0.65 else ('REVIEW' if total >= 0.4 else 'REJECT'),
    }


# ─── 6. Hiring Candidate Ranker ────────────────────────────────────────

def rank_candidates(job_posting) -> list:
    """Rank job applications by match quality."""
    from apps.hiring.models import JobApplication

    required_skills = set(s.lower() for s in (job_posting.skills_required or []))
    apps = JobApplication.objects.filter(job=job_posting).exclude(
        status__in=['REJECTED', 'WITHDRAWN']
    )

    ranked = []
    for app in apps:
        candidate_skills = set(s.lower() for s in (app.skills or []))
        skill_match = len(required_skills & candidate_skills) / max(len(required_skills), 1)
        exp_years = app.experience_years or 0
        exp_score = min(exp_years / 10.0, 1.0)
        completeness = sum([
            1 if app.cover_letter else 0,
            1 if app.portfolio_url else 0,
            1 if app.linkedin_url else 0,
            1 if app.resume else 0,
        ]) / 4.0
        rating = (app.rating or 3) / 5.0

        score = skill_match * 0.35 + exp_score * 0.25 + completeness * 0.15 + rating * 0.25
        ranked.append({
            'application_id': str(app.id),
            'applicant_name': app.applicant_name,
            'match_score': round(score * 100, 1),
            'skill_overlap': round(skill_match * 100, 1),
            'experience_score': round(exp_score * 100, 1),
            'completeness': round(completeness * 100, 1),
        })

    ranked.sort(key=lambda x: x['match_score'], reverse=True)
    return ranked


# ─── 7. Startup Valuation Estimator (regression) ───────────────────────

def estimate_valuation(startup) -> dict:
    """Estimate pre-money valuation using weighted factors."""
    from apps.startups.models import StartupMetric
    from apps.investments.models import Investment

    stage_mult = {
        'IDEA': 100_000, 'MVP': 300_000, 'SEED': 750_000,
        'EARLY': 2_000_000, 'GROWTH': 5_000_000,
        'SCALE': 15_000_000, 'MATURE': 30_000_000,
    }
    base = stage_mult.get(startup.stage, 500_000)

    industry_mult = INDUSTRY_GROWTH.get(startup.industry, 0.5) + 0.5
    team_mult = 1.0 + min(startup.team_size / 50.0, 1.0) * 0.5

    latest_revenue = StartupMetric.objects.filter(
        startup=startup, metric_type='REVENUE'
    ).order_by('-date').first()
    rev_mult = 1.0
    if latest_revenue and float(latest_revenue.value) > 0:
        rev_mult = 1.0 + min(float(latest_revenue.value) / 1_000_000, 3.0)

    total_raised = Investment.objects.filter(
        startup=startup, status='COMPLETED'
    ).aggregate(s=Sum('amount'))['s'] or 0
    funding_mult = 1.0 + min(float(total_raised) / 2_000_000, 2.0)

    valuation = base * industry_mult * team_mult * rev_mult * funding_mult
    return {
        'estimated_valuation': round(valuation, -3),
        'currency': 'AZN',
        'confidence': round(0.5 + 0.1 * (1 if startup.is_verified else 0) + 0.1 * min(startup.team_size / 20, 1), 2),
        'methodology': 'Multi-factor weighted estimation (stage, industry, team, revenue, funding)',
        'factors': {
            'stage_base': base,
            'industry_multiplier': round(industry_mult, 2),
            'team_multiplier': round(team_mult, 2),
            'revenue_multiplier': round(rev_mult, 2),
            'funding_multiplier': round(funding_mult, 2),
        },
    }


# ─── 8. Risk Assessment Scorer ─────────────────────────────────────────

def assess_risk(startup) -> dict:
    """Compute a risk score for investing in a startup."""
    from apps.startups.models import StartupMetric
    from apps.investments.models import Investment

    risks = []
    score = 0.0

    if startup.stage in ('IDEA', 'MVP'):
        score += 0.25
        risks.append('Early stage — high execution risk')

    if startup.team_size < 3:
        score += 0.15
        risks.append('Very small team — key person dependency')

    if not startup.is_verified:
        score += 0.10
        risks.append('Startup is not verified')

    burn = StartupMetric.objects.filter(
        startup=startup, metric_type='BURN_RATE'
    ).order_by('-date').first()
    runway = StartupMetric.objects.filter(
        startup=startup, metric_type='RUNWAY'
    ).order_by('-date').first()
    if burn and runway and float(runway.value) < 6:
        score += 0.20
        risks.append(f'Short runway ({runway.value} months) with active burn')

    rev_metrics = StartupMetric.objects.filter(
        startup=startup, metric_type='REVENUE'
    ).order_by('-date')[:2]
    if len(rev_metrics) == 2 and float(rev_metrics[0].value) < float(rev_metrics[1].value):
        score += 0.15
        risks.append('Revenue is declining')

    if not Investment.objects.filter(startup=startup, status='COMPLETED').exists():
        score += 0.10
        risks.append('No prior investment history')

    total_risk = min(score, 1.0)
    level = 'LOW' if total_risk < 0.3 else ('MEDIUM' if total_risk < 0.6 else 'HIGH')

    return {
        'risk_score': round(total_risk, 2),
        'risk_level': level,
        'risk_factors': risks,
        'investability': round(1.0 - total_risk, 2),
    }


# ─── 9. Ecosystem Health Score ──────────────────────────────────────────

def compute_ecosystem_health(tenant=None) -> dict:
    """Compute an overall ecosystem health score."""
    from apps.startups.models import Startup
    from apps.companies.models import Company
    from apps.investments.models import Investment
    from apps.programs.models import Program, Application
    from apps.hiring.models import JobPosting

    filters = {}
    if tenant:
        filters['tenant'] = tenant

    total_startups = Startup.objects.filter(**filters).count()
    verified = Startup.objects.filter(is_verified=True, **filters).count()
    growth_plus = Startup.objects.filter(
        stage__in=['GROWTH', 'SCALE', 'MATURE'], **filters
    ).count()

    total_companies = Company.objects.filter(**filters).count()
    total_invested = Investment.objects.filter(
        status='COMPLETED'
    ).aggregate(s=Sum('amount'))['s'] or 0

    active_programs = Program.objects.filter(status__in=['OPEN', 'IN_PROGRESS'], **filters).count()
    open_jobs = JobPosting.objects.filter(status='OPEN', **filters).count()

    s1 = min(total_startups / 100, 1.0) * 0.15
    s2 = (verified / max(total_startups, 1)) * 0.10
    s3 = (growth_plus / max(total_startups, 1)) * 0.15
    s4 = min(float(total_invested) / 10_000_000, 1.0) * 0.20
    s5 = min(active_programs / 10, 1.0) * 0.15
    s6 = min(total_companies / 50, 1.0) * 0.10
    s7 = min(open_jobs / 50, 1.0) * 0.15

    health = s1 + s2 + s3 + s4 + s5 + s6 + s7
    grade = 'A' if health >= 0.8 else ('B' if health >= 0.6 else ('C' if health >= 0.4 else ('D' if health >= 0.2 else 'F')))

    return {
        'health_score': round(health * 100, 1),
        'grade': grade,
        'components': {
            'startup_volume': round(s1 / 0.15 * 100, 1),
            'verification_rate': round(s2 / 0.10 * 100, 1),
            'maturity_rate': round(s3 / 0.15 * 100, 1),
            'investment_activity': round(s4 / 0.20 * 100, 1),
            'program_activity': round(s5 / 0.15 * 100, 1),
            'company_diversity': round(s6 / 0.10 * 100, 1),
            'job_market': round(s7 / 0.15 * 100, 1),
        },
    }


# ─── 10. Smart Text Summariser (Google Gemini integration) ─────────────

def summarise_with_gemini(text: str, max_length: int = 150) -> dict:
    """
    Summarise text using Google Gemini API.
    Falls back to extractive summary if API key not configured.
    """
    import os
    api_key = os.environ.get('GEMINI_API_KEY')

    if api_key:
        try:
            import requests
            resp = requests.post(
                f'https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key={api_key}',
                json={
                    'contents': [{
                        'parts': [{'text': (
                            f'Summarise the following text in {max_length} words or less. '
                            f'Be concise and professional:\n\n{text}'
                        )}]
                    }]
                },
                timeout=15,
            )
            if resp.status_code == 200:
                data = resp.json()
                summary = data['candidates'][0]['content']['parts'][0]['text']
                return {'summary': summary.strip(), 'engine': 'gemini-2.0-flash'}
        except Exception as e:
            logger.warning('Gemini API call failed: %s', e)

    sentences = text.replace('\n', '. ').split('. ')
    sentences = [s.strip() for s in sentences if len(s.strip()) > 20]
    summary = '. '.join(sentences[:3])
    if len(summary) > max_length * 6:
        summary = summary[:max_length * 6] + '...'
    return {'summary': summary, 'engine': 'extractive-fallback'}


def generate_startup_pitch(startup) -> dict:
    """Generate a pitch summary for a startup using Gemini or fallback."""
    text = (
        f'{startup.name} is a {startup.get_stage_display() if hasattr(startup, "get_stage_display") else startup.stage} '
        f'{startup.get_industry_display() if hasattr(startup, "get_industry_display") else startup.industry} startup '
        f'based in {startup.city or "Azerbaijan"}. '
        f'Team size: {startup.team_size}. '
        f'Description: {startup.description}'
    )
    return summarise_with_gemini(text, max_length=100)


def analyse_feedback_sentiment(feedback) -> dict:
    """
    Simple keyword-based sentiment analysis for feedback.
    Uses Gemini if available, otherwise rule-based.
    """
    import os
    text = f'{feedback.title}. {feedback.description}'

    api_key = os.environ.get('GEMINI_API_KEY')
    if api_key:
        try:
            import requests
            resp = requests.post(
                f'https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key={api_key}',
                json={
                    'contents': [{
                        'parts': [{'text': (
                            'Analyse the sentiment of this feedback and respond with ONLY a JSON '
                            'object like {"sentiment": "positive|negative|neutral", "confidence": 0.0-1.0, '
                            '"key_themes": ["theme1", "theme2"]}:\n\n' + text
                        )}]
                    }]
                },
                timeout=15,
            )
            if resp.status_code == 200:
                import json
                raw = resp.json()['candidates'][0]['content']['parts'][0]['text']
                raw = raw.strip().strip('`').strip()
                if raw.startswith('json'):
                    raw = raw[4:].strip()
                return json.loads(raw)
        except Exception as e:
            logger.warning('Gemini sentiment analysis failed: %s', e)

    positive = {'great', 'good', 'love', 'excellent', 'amazing', 'helpful', 'fast', 'easy', 'useful', 'thank'}
    negative = {'bug', 'broken', 'slow', 'crash', 'error', 'bad', 'terrible', 'hate', 'issue', 'problem', 'fail'}
    words = set(text.lower().split())
    pos = len(words & positive)
    neg = len(words & negative)

    if pos > neg:
        sentiment = 'positive'
    elif neg > pos:
        sentiment = 'negative'
    else:
        sentiment = 'neutral'

    return {
        'sentiment': sentiment,
        'confidence': round(max(pos, neg) / max(pos + neg, 1), 2),
        'key_themes': [feedback.category],
        'engine': 'rule-based',
    }
