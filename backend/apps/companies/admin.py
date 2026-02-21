from django.contrib import admin
from .models import Company, CompanyDocument


@admin.register(Company)
class CompanyAdmin(admin.ModelAdmin):
    list_display = [
        'name', 'company_type', 'size', 'industry',
        'is_verified', 'created_at',
    ]
    list_filter = ['company_type', 'size', 'is_verified']
    search_fields = ['name', 'tin', 'description']
    prepopulated_fields = {'slug': ('name',)}


@admin.register(CompanyDocument)
class CompanyDocumentAdmin(admin.ModelAdmin):
    list_display = ['company', 'document_type', 'title', 'uploaded_at']
    list_filter = ['document_type']
