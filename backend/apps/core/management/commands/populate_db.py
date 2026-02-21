"""
Management command to populate the database with realistic sample data.

Usage:
    python manage.py populate_db
    python manage.py populate_db --flush   (clear all data first)
"""

import random
from datetime import date, timedelta
from decimal import Decimal
from uuid import uuid4

from django.core.management.base import BaseCommand
from django.utils import timezone

from apps.tenants.models import Tenant
from apps.accounts.models import User
from apps.startups.models import Startup, StartupStageHistory, StartupMetric
from apps.companies.models import Company
from apps.programs.models import Program, Application
from apps.investments.models import Fund, InvestmentOpportunity, Investment
from apps.analytics.models import KPI
from apps.hiring.models import JobPosting, JobApplication
from apps.pages.models import LandingPage, PageSection, TeamMember
from apps.feedback.models import FeatureUpdate, Feedback, FeedbackComment
from apps.audit.models import AuditLog


class Command(BaseCommand):
    help = 'Populate the database with realistic sample data for the IRIA platform'

    def add_arguments(self, parser):
        parser.add_argument('--flush', action='store_true', help='Delete all existing data before populating')

    def handle(self, *args, **options):
        if options['flush']:
            self.stdout.write(self.style.WARNING('Flushing all data...'))
            for model in [
                FeedbackComment, Feedback, FeatureUpdate,
                TeamMember, PageSection, LandingPage,
                JobApplication, JobPosting,
                Investment, InvestmentOpportunity, Fund,
                Application, Program,
                StartupMetric, StartupStageHistory, Startup,
                Company, KPI, AuditLog,
                User, Tenant,
            ]:
                model.objects.all().delete()

        self.stdout.write('Creating tenants...')
        tenants = self._create_tenants()

        self.stdout.write('Creating users...')
        users = self._create_users(tenants)

        self.stdout.write('Creating startups...')
        startups = self._create_startups(tenants, users)

        self.stdout.write('Creating companies...')
        self._create_companies(tenants)

        self.stdout.write('Creating programs & applications...')
        programs = self._create_programs(tenants, users, startups)

        self.stdout.write('Creating funds & investments...')
        self._create_investments(tenants, users, startups)

        self.stdout.write('Creating KPIs...')
        self._create_kpis(tenants)

        self.stdout.write('Creating job postings...')
        self._create_hiring(tenants, users, startups)

        self.stdout.write('Creating landing pages...')
        self._create_pages(startups, users)

        self.stdout.write('Creating feedback & updates...')
        self._create_feedback(users)

        self.stdout.write(self.style.SUCCESS('\nDatabase populated successfully!'))
        self.stdout.write(self.style.SUCCESS(f'  Admin login:  admin@iria.az / admin123456'))
        self.stdout.write(self.style.SUCCESS(f'  Tenant admin: tenant@iria.az / admin123456'))
        self.stdout.write(self.style.SUCCESS(f'  Startup owner: startup@iria.az / admin123456'))
        self.stdout.write(self.style.SUCCESS(f'  Investor:     investor@iria.az / admin123456'))

    def _create_tenants(self):
        data = [
            ('IRIA Government', 'iria-gov', 'GOVERNMENT'),
            ('Baku Startup Hub', 'baku-hub', 'ACCELERATOR'),
            ('AzInnovation Fund', 'az-fund', 'FUND'),
            ('TechPark Azerbaijan', 'techpark-az', 'COMPANY'),
        ]
        tenants = []
        for name, slug, ttype in data:
            t, _ = Tenant.objects.get_or_create(slug=slug, defaults={
                'name': name, 'type': ttype, 'is_active': True,
            })
            tenants.append(t)
        return tenants

    def _create_users(self, tenants):
        users_data = [
            ('admin@iria.az', 'Admin', 'User', 'PLATFORM_ADMIN', tenants[0]),
            ('tenant@iria.az', 'Tenant', 'Admin', 'TENANT_ADMIN', tenants[0]),
            ('startup@iria.az', 'Startup', 'Owner', 'STARTUP_OWNER', tenants[1]),
            ('investor@iria.az', 'Investor', 'User', 'INVESTOR', tenants[2]),
            ('reviewer@iria.az', 'Reviewer', 'User', 'REVIEWER', tenants[0]),
            ('viewer@iria.az', 'Viewer', 'User', 'VIEWER', tenants[0]),
            ('startup2@iria.az', 'Ali', 'Mammadov', 'STARTUP_OWNER', tenants[1]),
            ('startup3@iria.az', 'Leyla', 'Hasanova', 'STARTUP_OWNER', tenants[1]),
            ('investor2@iria.az', 'Rashad', 'Aliyev', 'INVESTOR', tenants[2]),
            ('tenant2@iria.az', 'Nigar', 'Babayeva', 'TENANT_ADMIN', tenants[3]),
        ]
        users = []
        for email, fn, ln, role, tenant in users_data:
            u, created = User.objects.get_or_create(email=email, defaults={
                'first_name': fn, 'last_name': ln, 'role': role,
                'tenant': tenant, 'is_active': True,
                'is_staff': role == 'PLATFORM_ADMIN',
            })
            if created:
                u.set_password('admin123456')
                u.save()
            users.append(u)
        return users

    def _create_startups(self, tenants, users):
        startup_data = [
            ('PayAz', 'payaz', 'FINTECH', 'GROWTH', 'Digital payments platform for Azerbaijan', 18),
            ('MedTech AZ', 'medtech-az', 'HEALTHTECH', 'SEED', 'Telemedicine platform connecting patients with doctors', 6),
            ('EduNova', 'edunova', 'EDTECH', 'MVP', 'AI-powered adaptive learning for K-12', 4),
            ('AgriSmart', 'agrismart', 'AGRITECH', 'EARLY', 'IoT sensors for precision agriculture', 8),
            ('CyberShield AZ', 'cybershield-az', 'CYBERSECURITY', 'GROWTH', 'Cybersecurity solutions for SMEs', 22),
            ('DeepVision', 'deepvision', 'AI_ML', 'SEED', 'Computer vision for industrial quality control', 5),
            ('GreenEnergy AZ', 'greenenergy-az', 'CLEANTECH', 'EARLY', 'Solar energy management platform', 10),
            ('ShopLocal', 'shoplocal', 'ECOMMERCE', 'MVP', 'Hyperlocal marketplace for Azerbaijani goods', 3),
            ('DataCloud AZ', 'datacloud-az', 'SAAS', 'SCALE', 'Cloud data analytics for enterprises', 35),
            ('IoTConnect', 'iotconnect', 'IOT', 'IDEA', 'Smart city IoT management system', 2),
            ('FinBot', 'finbot', 'FINTECH', 'SEED', 'AI chatbot for personal finance management', 4),
            ('HealthTrack', 'healthtrack', 'HEALTHTECH', 'MVP', 'Wearable health monitoring platform', 5),
        ]
        startups = []
        founders = [u for u in users if u.role == 'STARTUP_OWNER']
        for i, (name, slug, industry, stage, desc, team) in enumerate(startup_data):
            tenant = tenants[i % len(tenants)]
            founder = founders[i % len(founders)]
            s, _ = Startup.objects.get_or_create(slug=slug, defaults={
                'name': name, 'description': desc, 'stage': stage,
                'industry': industry, 'team_size': team,
                'founder': founder, 'tenant': tenant,
                'city': random.choice(['Baku', 'Ganja', 'Sumgait', 'Mingachevir']),
                'country': 'Azerbaijan', 'is_verified': random.random() > 0.3,
                'founded_date': date.today() - timedelta(days=random.randint(90, 1500)),
                'tags': random.sample(['B2B', 'B2C', 'SaaS', 'Mobile', 'AI', 'Blockchain', 'IoT', 'GovTech'], 3),
            })
            startups.append(s)

            stages_order = ['IDEA', 'MVP', 'SEED', 'EARLY', 'GROWTH', 'SCALE', 'MATURE']
            idx = stages_order.index(stage)
            for j in range(idx):
                StartupStageHistory.objects.get_or_create(
                    startup=s, from_stage=stages_order[j], to_stage=stages_order[j + 1],
                    defaults={'changed_by': founder, 'notes': f'Progressed to {stages_order[j+1]}'}
                )

            metrics_types = ['REVENUE', 'USERS', 'MRR', 'BURN_RATE', 'RUNWAY', 'EMPLOYEES']
            for m_type in random.sample(metrics_types, min(4, len(metrics_types))):
                for months_ago in range(6):
                    d = date.today() - timedelta(days=months_ago * 30)
                    base_val = {'REVENUE': 50000, 'USERS': 5000, 'MRR': 8000, 'BURN_RATE': 15000, 'RUNWAY': 18, 'EMPLOYEES': team}
                    val = base_val.get(m_type, 1000) * (1 + random.uniform(-0.2, 0.3)) * (1 + months_ago * 0.05)
                    StartupMetric.objects.get_or_create(
                        startup=s, metric_type=m_type, date=d,
                        defaults={'value': Decimal(str(round(val, 2)))}
                    )
        return startups

    def _create_companies(self, tenants):
        companies_data = [
            ('AzTech Solutions', 'aztech', 'RESIDENT', 'Software consulting and development', 'SAAS', 150),
            ('CaspianIT', 'caspianit', 'RESIDENT', 'IT outsourcing and managed services', 'IT Services', 85),
            ('GlobalSoft AZ', 'globalsoft-az', 'NON_RESIDENT', 'International software house branch', 'SAAS', 200),
            ('SecureNet', 'securenet', 'RESIDENT', 'Network security and compliance', 'Cybersecurity', 45),
            ('CloudBase AZ', 'cloudbase-az', 'RESIDENT', 'Cloud hosting and infrastructure', 'Cloud', 60),
            ('DataMind', 'datamind', 'NON_RESIDENT', 'Data science consulting firm', 'AI/ML', 30),
        ]
        for name, slug, ctype, desc, industry, emp in companies_data:
            tenant = random.choice(tenants)
            Company.objects.get_or_create(slug=slug, defaults={
                'name': name, 'tin': f'AZ{random.randint(1000000, 9999999)}',
                'company_type': ctype, 'description': desc,
                'industry': industry, 'employee_count': emp,
                'city': 'Baku', 'country': 'Azerbaijan',
                'tenant': tenant, 'is_verified': random.random() > 0.3,
                'contact_email': f'info@{slug}.az',
                'annual_revenue': Decimal(str(random.randint(100000, 5000000))),
                'founded_year': random.randint(2010, 2023),
                'services': random.sample(['Web Dev', 'Mobile Dev', 'DevOps', 'Consulting', 'AI', 'QA'], 3),
                'certifications': random.sample(['ISO 27001', 'ISO 9001', 'CMMI Level 3', 'SOC 2'], 2),
            })

    def _create_programs(self, tenants, users, startups):
        programs_data = [
            ('IRIA Accelerator 2026', 'iria-accel-2026', 'ACCELERATION', 'OPEN', 20),
            ('GovTech Incubation', 'govtech-incub', 'INCUBATION', 'IN_PROGRESS', 15),
            ('Startup Mentorship Program', 'mentor-2026', 'MENTORSHIP', 'OPEN', 30),
            ('Innovation Grant Fund', 'innov-grant', 'GRANT', 'OPEN', 50),
            ('AI Bootcamp 2026', 'ai-bootcamp', 'ACCELERATION', 'DRAFT', 25),
        ]
        programs = []
        for name, slug, ptype, status, max_p in programs_data:
            p, _ = Program.objects.get_or_create(slug=slug, defaults={
                'name': name, 'program_type': ptype, 'status': status,
                'description': f'{name} — supporting innovative startups in Azerbaijan.',
                'eligibility_criteria': 'Must be registered in Azerbaijan, pre-Series A stage.',
                'benefits': ['Mentorship', 'Funding', 'Office Space', 'Network Access'],
                'start_date': date.today() + timedelta(days=random.randint(10, 60)),
                'end_date': date.today() + timedelta(days=random.randint(120, 365)),
                'application_deadline': timezone.now() + timedelta(days=random.randint(15, 45)),
                'max_participants': max_p,
                'tenant': random.choice(tenants),
                'created_by': users[0],
            })
            programs.append(p)

        for s in startups[:8]:
            prog = random.choice(programs[:3])
            Application.objects.get_or_create(
                program=prog, startup=s,
                defaults={
                    'applicant': s.founder,
                    'status': random.choice(['SUBMITTED', 'UNDER_REVIEW', 'ACCEPTED', 'REJECTED']),
                    'motivation': f'{s.name} is a perfect fit for {prog.name} because of our innovative approach.',
                    'submitted_at': timezone.now() - timedelta(days=random.randint(1, 30)),
                }
            )
        return programs

    def _create_investments(self, tenants, users, startups):
        investors = [u for u in users if u.role == 'INVESTOR']
        funds_data = [
            ('Azerbaijan Innovation Fund', 'az-innov-fund', 'GOVERNMENT', 50_000_000),
            ('Caspian Ventures', 'caspian-vc', 'VC', 20_000_000),
            ('Baku Angel Network', 'baku-angels', 'ANGEL', 5_000_000),
            ('AzCorp Ventures', 'azcorp-vc', 'CORPORATE', 15_000_000),
        ]
        funds = []
        for name, slug, ftype, capital in funds_data:
            f, _ = Fund.objects.get_or_create(slug=slug, defaults={
                'name': name, 'fund_type': ftype,
                'description': f'{name} — investing in Azerbaijan\'s future.',
                'total_capital': Decimal(str(capital)),
                'available_capital': Decimal(str(capital * random.uniform(0.3, 0.8))),
                'focus_industries': random.sample(['FINTECH', 'AI_ML', 'HEALTHTECH', 'SAAS', 'CYBERSECURITY'], 3),
                'focus_stages': random.sample(['SEED', 'EARLY', 'GROWTH'], 2),
                'min_investment': Decimal('25000'),
                'max_investment': Decimal('2000000'),
                'manager': random.choice(investors),
                'tenant': random.choice(tenants),
                'is_active': True,
            })
            funds.append(f)

        for s in startups[:6]:
            opp, _ = InvestmentOpportunity.objects.get_or_create(
                startup=s, title=f'{s.name} — Series Seed Round',
                defaults={
                    'description': f'Investment opportunity in {s.name}.',
                    'amount_requested': Decimal(str(random.randint(100000, 2000000))),
                    'equity_offered': Decimal(str(random.uniform(5, 25))),
                    'valuation': Decimal(str(random.randint(500000, 10000000))),
                    'round_type': random.choice(['Pre-Seed', 'Seed', 'Series A']),
                    'status': random.choice(['OPEN', 'UNDER_REVIEW', 'CLOSED']),
                    'closing_date': date.today() + timedelta(days=random.randint(30, 120)),
                }
            )

            if random.random() > 0.4:
                Investment.objects.get_or_create(
                    fund=random.choice(funds), startup=s,
                    defaults={
                        'opportunity': opp,
                        'amount': Decimal(str(random.randint(50000, 1000000))),
                        'equity_percentage': Decimal(str(random.uniform(2, 15))),
                        'round_type': opp.round_type,
                        'status': random.choice(['PLEDGED', 'COMPLETED']),
                        'investment_date': date.today() - timedelta(days=random.randint(10, 200)),
                    }
                )

    def _create_kpis(self, tenants):
        kpis_data = [
            ('Total Startups Registered', 'ECOSYSTEM', 150, 'startups'),
            ('Verified Startups', 'STARTUP', 100, 'startups'),
            ('Total Investment Volume', 'INVESTMENT', 50000000, 'AZN'),
            ('Active Programs', 'PROGRAM', 10, 'programs'),
            ('Application Acceptance Rate', 'PROGRAM', 40, '%'),
            ('New Jobs Created', 'ECOSYSTEM', 200, 'jobs'),
            ('IT Companies Registered', 'COMPANY', 50, 'companies'),
            ('Average Startup Valuation', 'STARTUP', 2000000, 'AZN'),
            ('Fund Capital Deployed', 'INVESTMENT', 30000000, 'AZN'),
            ('Ecosystem Health Index', 'ECOSYSTEM', 80, 'score'),
        ]
        for name, cat, target, unit in kpis_data:
            KPI.objects.get_or_create(
                name=name,
                defaults={
                    'description': f'KPI tracking: {name}',
                    'category': cat,
                    'target_value': Decimal(str(target)),
                    'current_value': Decimal(str(int(target * random.uniform(0.4, 1.2)))),
                    'unit': unit,
                    'period_start': date.today().replace(day=1),
                    'period_end': date.today().replace(day=1) + timedelta(days=90),
                    'tenant': random.choice(tenants),
                }
            )

    def _create_hiring(self, tenants, users, startups):
        jobs_data = [
            ('Senior Backend Developer', 'FULL_TIME', 'SENIOR', ['Python', 'Django', 'PostgreSQL', 'Docker']),
            ('Frontend Engineer', 'FULL_TIME', 'MID', ['React', 'TypeScript', 'Next.js', 'Tailwind']),
            ('ML Engineer', 'FULL_TIME', 'SENIOR', ['Python', 'TensorFlow', 'PyTorch', 'MLOps']),
            ('Product Manager', 'FULL_TIME', 'MID', ['Agile', 'Jira', 'Analytics', 'UX']),
            ('DevOps Engineer', 'CONTRACT', 'MID', ['Docker', 'Kubernetes', 'AWS', 'CI/CD']),
            ('QA Automation Engineer', 'FULL_TIME', 'JUNIOR', ['Selenium', 'Python', 'Cypress', 'API Testing']),
            ('Data Analyst Intern', 'INTERNSHIP', 'INTERN', ['SQL', 'Python', 'Excel', 'Power BI']),
            ('UI/UX Designer', 'FULL_TIME', 'MID', ['Figma', 'Adobe XD', 'Prototyping', 'User Research']),
        ]
        for title, jtype, level, skills in jobs_data:
            s = random.choice(startups[:6])
            job, _ = JobPosting.objects.get_or_create(
                slug=title.lower().replace(' ', '-') + f'-{s.slug}',
                defaults={
                    'startup': s, 'title': title,
                    'description': f'We are looking for a {title} to join {s.name}.',
                    'requirements': f'Required: {", ".join(skills)}. {level}-level experience.',
                    'responsibilities': f'Build and maintain {s.industry.lower()} products.',
                    'job_type': jtype, 'experience_level': level,
                    'location': 'Baku, Azerbaijan',
                    'is_remote': random.random() > 0.5,
                    'salary_min': Decimal(str(random.randint(800, 2000))),
                    'salary_max': Decimal(str(random.randint(2500, 6000))),
                    'skills_required': skills,
                    'benefits': ['Health Insurance', 'Remote Work', 'Training Budget'],
                    'status': 'OPEN', 'tenant': s.tenant,
                    'posted_by': s.founder,
                    'deadline': date.today() + timedelta(days=random.randint(15, 60)),
                }
            )

            for k in range(random.randint(2, 6)):
                names = ['Kamran Huseynov', 'Aysel Mammadova', 'Tural Ibrahimov', 'Gunel Aliyeva',
                         'Elvin Hajiyev', 'Nigar Sultanova', 'Samir Rzayev', 'Lamiya Gasimova']
                name = names[k % len(names)]
                JobApplication.objects.get_or_create(
                    job=job, applicant_email=f'{name.split()[0].lower()}{k}@mail.az',
                    defaults={
                        'applicant_name': name,
                        'applicant_phone': f'+994{random.randint(50, 77)}{random.randint(1000000, 9999999)}',
                        'cover_letter': f'I am excited to apply for {title} at {s.name}.',
                        'experience_years': random.randint(0, 10),
                        'skills': random.sample(skills + ['Git', 'Linux', 'Agile', 'Communication'], min(5, len(skills) + 2)),
                        'status': random.choice(['PENDING', 'REVIEWING', 'SHORTLISTED', 'INTERVIEW']),
                        'rating': random.randint(1, 5) if random.random() > 0.3 else None,
                    }
                )

    def _create_pages(self, startups, users):
        for s in startups[:5]:
            page, _ = LandingPage.objects.get_or_create(
                startup=s,
                defaults={
                    'slug': s.slug,
                    'status': 'PUBLISHED' if random.random() > 0.3 else 'DRAFT',
                    'meta_title': f'{s.name} — Innovation from Azerbaijan',
                    'meta_description': s.description[:200],
                    'theme': {'primary_color': '#3B82F6', 'background_color': '#FFFFFF', 'font': 'Inter'},
                    'navbar_links': [{'label': 'About', 'href': '#about'}, {'label': 'Team', 'href': '#team'}],
                    'footer_text': f'© 2026 {s.name}. All rights reserved.',
                    'published_by': s.founder,
                    'published_at': timezone.now() if random.random() > 0.3 else None,
                }
            )
            sections = [
                ('HERO', 'Welcome', s.description[:100], {'cta_text': 'Learn More', 'cta_link': '#about'}),
                ('ABOUT', 'About Us', s.description, {'layout': 'centered'}),
                ('STATS', 'Our Numbers', '', {'items': [{'label': 'Team', 'value': str(s.team_size)}, {'label': 'Stage', 'value': s.stage}]}),
                ('CTA', 'Get In Touch', 'Interested in what we do?', {'button_text': 'Contact Us'}),
            ]
            for idx, (stype, title, subtitle, content) in enumerate(sections):
                PageSection.objects.get_or_create(
                    page=page, section_type=stype, order=idx,
                    defaults={'title': title, 'subtitle': subtitle, 'content': content, 'is_visible': True}
                )

            team_names = [('Farid', 'CEO'), ('Aydan', 'CTO'), ('Orkhan', 'COO'), ('Sevinc', 'CMO')]
            for idx, (name, role) in enumerate(team_names[:random.randint(2, 4)]):
                TeamMember.objects.get_or_create(
                    page=page, name=f'{name} {s.name.split()[0]}li',
                    defaults={'role': role, 'bio': f'{role} at {s.name}', 'order': idx}
                )

    def _create_feedback(self, users):
        updates_data = [
            ('AI-Powered Startup Scoring', 'NEW_FEATURE', '2.0.0'),
            ('Improved Dashboard Performance', 'IMPROVEMENT', '1.9.5'),
            ('Fixed Login MFA Bug', 'BUG_FIX', '1.9.4'),
            ('Security Audit Improvements', 'SECURITY', '1.9.3'),
            ('New Hiring Pipeline Charts', 'NEW_FEATURE', '1.9.2'),
        ]
        for title, utype, version in updates_data:
            FeatureUpdate.objects.get_or_create(
                title=title,
                defaults={
                    'description': f'{title} — enhancing the IRIA platform experience.',
                    'update_type': utype, 'version': version,
                    'is_published': True,
                    'published_at': timezone.now() - timedelta(days=random.randint(1, 60)),
                    'author': users[0],
                }
            )

        feedbacks_data = [
            ('Add dark mode', 'Would love a dark theme option', 'FEATURE_REQUEST', 'MEDIUM'),
            ('Dashboard loads slowly', 'Analytics page takes 5+ seconds', 'BUG', 'HIGH'),
            ('Export to PDF', 'Need to export reports to PDF', 'FEATURE_REQUEST', 'LOW'),
            ('Better mobile experience', 'Tables are hard to read on phone', 'UX', 'MEDIUM'),
            ('Two-factor not working', 'MFA setup QR not scanning', 'BUG', 'CRITICAL'),
            ('Add Slack integration', 'Notify on new applications via Slack', 'IMPROVEMENT', 'LOW'),
        ]
        for title, desc, cat, priority in feedbacks_data:
            fb, _ = Feedback.objects.get_or_create(
                title=title,
                defaults={
                    'user': random.choice(users),
                    'description': desc, 'category': cat, 'priority': priority,
                    'status': random.choice(['OPEN', 'UNDER_REVIEW', 'PLANNED', 'IN_PROGRESS']),
                    'is_public': True,
                    'votes_count': random.randint(0, 25),
                }
            )
            for _ in range(random.randint(0, 3)):
                FeedbackComment.objects.get_or_create(
                    feedback=fb, user=random.choice(users),
                    body=f'Comment on "{title}" — this is important.',
                    defaults={'is_admin_reply': random.random() > 0.7}
                )
