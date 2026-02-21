from rest_framework import serializers


class StartupIdSerializer(serializers.Serializer):
    startup_id = serializers.UUIDField()


class TextInputSerializer(serializers.Serializer):
    text = serializers.CharField(max_length=10000)
    max_length = serializers.IntegerField(default=150, min_value=50, max_value=500)


class JobIdSerializer(serializers.Serializer):
    job_id = serializers.UUIDField()


class ApplicationIdSerializer(serializers.Serializer):
    application_id = serializers.UUIDField()


class FeedbackIdSerializer(serializers.Serializer):
    feedback_id = serializers.UUIDField()
