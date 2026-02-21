from rest_framework import serializers
from .models import FeatureUpdate, Feedback, FeedbackVote, FeedbackComment


class FeatureUpdateSerializer(serializers.ModelSerializer):
    author_name = serializers.CharField(
        source='author.full_name', read_only=True, default=None,
    )

    class Meta:
        model = FeatureUpdate
        fields = [
            'id', 'title', 'description', 'version', 'update_type',
            'is_published', 'published_at', 'author', 'author_name',
            'image', 'created_at',
        ]
        read_only_fields = ['id', 'author', 'created_at']


class FeedbackCommentSerializer(serializers.ModelSerializer):
    user_name = serializers.CharField(
        source='user.full_name', read_only=True, default=None,
    )

    class Meta:
        model = FeedbackComment
        fields = [
            'id', 'body', 'user', 'user_name',
            'is_admin_reply', 'created_at',
        ]
        read_only_fields = ['id', 'user', 'is_admin_reply', 'created_at']


class FeedbackSerializer(serializers.ModelSerializer):
    user_name = serializers.CharField(
        source='user.full_name', read_only=True, default=None,
    )
    comments = FeedbackCommentSerializer(many=True, read_only=True)
    has_voted = serializers.SerializerMethodField()

    class Meta:
        model = Feedback
        fields = [
            'id', 'user', 'user_name', 'title', 'description',
            'category', 'priority', 'status', 'screenshot',
            'admin_response', 'responded_by', 'votes_count',
            'is_public', 'has_voted', 'comments',
            'created_at', 'updated_at',
        ]
        read_only_fields = [
            'id', 'user', 'status', 'admin_response', 'responded_by',
            'votes_count', 'created_at', 'updated_at',
        ]

    def get_has_voted(self, obj):
        request = self.context.get('request')
        if request and request.user.is_authenticated:
            return obj.votes.filter(user=request.user).exists()
        return False


class FeedbackCreateSerializer(serializers.ModelSerializer):
    class Meta:
        model = Feedback
        fields = ['title', 'description', 'category', 'priority', 'screenshot', 'is_public']


class FeedbackListSerializer(serializers.ModelSerializer):
    user_name = serializers.CharField(
        source='user.full_name', read_only=True, default=None,
    )
    comments_count = serializers.SerializerMethodField()

    class Meta:
        model = Feedback
        fields = [
            'id', 'user_name', 'title', 'category', 'priority',
            'status', 'votes_count', 'comments_count', 'created_at',
        ]

    def get_comments_count(self, obj):
        return obj.comments.count()


class FeedbackAdminUpdateSerializer(serializers.Serializer):
    status = serializers.ChoiceField(
        choices=['UNDER_REVIEW', 'PLANNED', 'IN_PROGRESS', 'COMPLETED', 'DECLINED'],
    )
    admin_response = serializers.CharField(required=False, allow_blank=True)
