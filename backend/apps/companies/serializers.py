from rest_framework import serializers
from .models import Company, CompanyDocument


class CompanyDocumentSerializer(serializers.ModelSerializer):
    class Meta:
        model = CompanyDocument
        fields = ['id', 'document_type', 'title', 'file', 'uploaded_by', 'uploaded_at']
        read_only_fields = ['id', 'uploaded_by', 'uploaded_at']


class CompanySerializer(serializers.ModelSerializer):
    documents = CompanyDocumentSerializer(many=True, read_only=True)
    verified_by_name = serializers.CharField(
        source='verified_by.full_name', read_only=True, default=None,
    )

    class Meta:
        model = Company
        fields = [
            'id', 'name', 'slug', 'tin', 'company_type', 'size',
            'description', 'industry', 'website', 'logo', 'address',
            'city', 'country', 'contact_email', 'contact_phone',
            'employee_count', 'annual_revenue', 'founded_year',
            'registration_number', 'is_verified', 'verified_at',
            'verified_by_name', 'services', 'certifications',
            'documents', 'tenant', 'created_at', 'updated_at',
        ]
        read_only_fields = [
            'id', 'is_verified', 'verified_at',
            'verified_by_name', 'created_at', 'updated_at',
        ]


class CompanyListSerializer(serializers.ModelSerializer):
    class Meta:
        model = Company
        fields = [
            'id', 'name', 'slug', 'company_type', 'size', 'industry',
            'city', 'country', 'employee_count', 'is_verified', 'logo',
        ]
