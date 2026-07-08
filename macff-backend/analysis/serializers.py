"""
serializers.py - DRF Serializers for MACFF
"""
from rest_framework import serializers
from .models import Dataset


class DatasetSerializer(serializers.ModelSerializer):
    has_mapping = serializers.SerializerMethodField()

    class Meta:
        model = Dataset
        fields = ['id', 'name', 'file_path', 'column_mapping',
                  'uploaded_at', 'row_count', 'has_mapping']
        read_only_fields = ['id', 'uploaded_at']

    def get_has_mapping(self, obj):
        return bool(obj.column_mapping)
