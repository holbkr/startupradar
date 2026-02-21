from rest_framework import serializers
from .models import LandingPage, PageSection, TeamMember


class TeamMemberSerializer(serializers.ModelSerializer):
    class Meta:
        model = TeamMember
        fields = [
            'id', 'name', 'role', 'bio', 'photo',
            'linkedin', 'order', 'created_at',
        ]
        read_only_fields = ['id', 'created_at']


class PageSectionSerializer(serializers.ModelSerializer):
    class Meta:
        model = PageSection
        fields = [
            'id', 'section_type', 'title', 'subtitle', 'content',
            'background_image', 'config', 'order', 'is_visible',
        ]
        read_only_fields = ['id']


class LandingPageSerializer(serializers.ModelSerializer):
    sections = PageSectionSerializer(many=True, read_only=True)
    team_members = TeamMemberSerializer(many=True, read_only=True)
    startup_name = serializers.CharField(source='startup.name', read_only=True)
    startup_logo = serializers.ImageField(source='startup.logo', read_only=True)
    startup_industry = serializers.CharField(source='startup.industry', read_only=True)

    class Meta:
        model = LandingPage
        fields = [
            'id', 'startup', 'startup_name', 'startup_logo', 'startup_industry',
            'slug', 'status', 'custom_domain',
            'meta_title', 'meta_description', 'meta_keywords', 'og_image',
            'theme', 'navbar_links', 'footer_text', 'analytics_id',
            'sections', 'team_members',
            'published_at', 'created_at', 'updated_at',
        ]
        read_only_fields = ['id', 'published_at', 'created_at', 'updated_at']


class LandingPageListSerializer(serializers.ModelSerializer):
    startup_name = serializers.CharField(source='startup.name', read_only=True)

    class Meta:
        model = LandingPage
        fields = [
            'id', 'startup', 'startup_name', 'slug',
            'status', 'meta_title', 'updated_at',
        ]


class PublicLandingPageSerializer(serializers.ModelSerializer):
    """Serializer for the public (no-auth) endpoint — published pages only."""
    sections = serializers.SerializerMethodField()
    team_members = TeamMemberSerializer(many=True, read_only=True)
    startup_name = serializers.CharField(source='startup.name', read_only=True)
    startup_logo = serializers.ImageField(source='startup.logo', read_only=True)
    startup_description = serializers.CharField(source='startup.description', read_only=True)
    startup_industry = serializers.CharField(source='startup.industry', read_only=True)
    startup_website = serializers.URLField(source='startup.website', read_only=True)

    class Meta:
        model = LandingPage
        fields = [
            'slug', 'startup_name', 'startup_logo', 'startup_description',
            'startup_industry', 'startup_website',
            'meta_title', 'meta_description', 'meta_keywords', 'og_image',
            'theme', 'navbar_links', 'footer_text', 'analytics_id',
            'sections', 'team_members',
        ]

    def get_sections(self, obj):
        visible = obj.sections.filter(is_visible=True)
        return PageSectionSerializer(visible, many=True).data
