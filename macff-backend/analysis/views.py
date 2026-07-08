"""
views.py - API Endpoints for MACFF
Each view loads the dataset, calls statistical.py functions, and returns JSON.
"""

import os
import json
import pandas as pd
from django.conf import settings
from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework import status
from rest_framework.parsers import MultiPartParser, FormParser, JSONParser

from .models import Dataset
from . import statistical as stat


def load_dataset(dataset_id):
    """Helper: load dataset from DB and return (df, col_map) or raise."""
    try:
        ds = Dataset.objects.get(id=dataset_id)
        df = pd.read_csv(ds.file_path)
        return df, ds.column_mapping
    except Dataset.DoesNotExist:
        return None, None
    except Exception as e:
        return None, None


class UploadDataView(APIView):
    """POST /api/upload/ - Upload CSV and map columns."""
    parser_classes = [MultiPartParser, FormParser]

    def post(self, request):
        file = request.FILES.get('file')
        if not file:
            return Response({'error': 'No file uploaded'}, status=400)

        if not file.name.endswith('.csv'):
            return Response({'error': 'Only CSV files are accepted'}, status=400)

        # Save file
        upload_dir = os.path.join(settings.MEDIA_ROOT, 'uploads')
        os.makedirs(upload_dir, exist_ok=True)
        file_path = os.path.join(upload_dir, file.name)
        with open(file_path, 'wb+') as dest:
            for chunk in file.chunks():
                dest.write(chunk)

        # Read CSV
        try:
            df = pd.read_csv(file_path)
        except Exception as e:
            return Response({'error': f'Could not parse CSV: {str(e)}'}, status=400)

        columns = list(df.columns)
        preview = df.head(10).replace({float('nan'): None}).to_dict(orient='records')

        # Save dataset record (no mapping yet)
        ds = Dataset.objects.create(
            name=file.name,
            file_path=file_path,
            column_mapping={},
            row_count=len(df)
        )

        return Response({
            'dataset_id': ds.id,
            'columns': columns,
            'row_count': len(df),
            'preview': preview
        })


class SaveMappingView(APIView):
    """POST /api/mapping/ - Save column-to-variable mapping."""
    parser_classes = [JSONParser]

    def post(self, request):
        dataset_id = request.data.get('dataset_id')
        mapping = request.data.get('mapping')  # {'T': col_name, 'R': ..., ...}

        if not dataset_id or not mapping:
            return Response({'error': 'dataset_id and mapping required'}, status=400)

        required = {'T', 'R', 'H', 'W', 'Y'}
        if not required.issubset(set(mapping.keys())):
            return Response({'error': f'Mapping must include: {required}'}, status=400)

        try:
            ds = Dataset.objects.get(id=dataset_id)
            ds.column_mapping = mapping
            ds.save()
            return Response({'success': True, 'dataset_id': ds.id, 'mapping': mapping})
        except Dataset.DoesNotExist:
            return Response({'error': 'Dataset not found'}, status=404)


class DescriptiveStatsView(APIView):
    """GET /api/descriptive/?dataset_id=X"""

    def get(self, request):
        dataset_id = request.query_params.get('dataset_id')
        if not dataset_id:
            return Response({'error': 'dataset_id required'}, status=400)

        df, col_map = load_dataset(dataset_id)
        if df is None:
            return Response({'error': 'Dataset not found'}, status=404)
        if not col_map:
            return Response({'error': 'Column mapping not set'}, status=400)

        result = stat.compute_descriptive_stats(df, col_map)
        return Response(result)


class DistributionView(APIView):
    """GET /api/distributions/?dataset_id=X"""

    def get(self, request):
        dataset_id = request.query_params.get('dataset_id')
        if not dataset_id:
            return Response({'error': 'dataset_id required'}, status=400)

        df, col_map = load_dataset(dataset_id)
        if df is None:
            return Response({'error': 'Dataset not found'}, status=404)
        if not col_map:
            return Response({'error': 'Column mapping not set'}, status=400)

        result = stat.fit_all_distributions(df, col_map)
        return Response(result)


class ProbabilityView(APIView):
    """POST /api/probability/ - Compute probability for a variable."""
    parser_classes = [JSONParser]

    def post(self, request):
        dataset_id = request.data.get('dataset_id')
        var = request.data.get('variable')            # 'T','R','H','W','Y'
        params = request.data.get('params', {})       # distribution params
        calc_type = request.data.get('calc_type')     # 'less','greater','between'
        a = request.data.get('a')
        b = request.data.get('b')

        if not all([dataset_id, var, calc_type]):
            return Response({'error': 'dataset_id, variable, calc_type required'}, status=400)

        # If no params provided, fit distribution first
        if not params:
            df, col_map = load_dataset(dataset_id)
            if df is None:
                return Response({'error': 'Dataset not found'}, status=404)
            dists = stat.fit_all_distributions(df, col_map)
            params = dists.get(var, {}).get('params', {})

        prob = stat.compute_probability(var, params, calc_type, a, b)
        return Response({'probability': round(prob, 6), 'variable': var, 'calc_type': calc_type})


class ConfidenceIntervalsView(APIView):
    """GET /api/confidence/?dataset_id=X&level=0.95"""

    def get(self, request):
        dataset_id = request.query_params.get('dataset_id')
        level = float(request.query_params.get('level', 0.95))

        if not dataset_id:
            return Response({'error': 'dataset_id required'}, status=400)

        df, col_map = load_dataset(dataset_id)
        if df is None:
            return Response({'error': 'Dataset not found'}, status=404)
        if not col_map:
            return Response({'error': 'Column mapping not set'}, status=400)

        result = stat.compute_confidence_intervals(df, col_map, confidence=level)
        return Response({'confidence_level': level, 'intervals': result})


class SimpleRegressionView(APIView):
    """GET /api/regression/simple/?dataset_id=X&predictor=T"""

    def get(self, request):
        dataset_id = request.query_params.get('dataset_id')
        predictor = request.query_params.get('predictor', 'T')

        if not dataset_id:
            return Response({'error': 'dataset_id required'}, status=400)

        df, col_map = load_dataset(dataset_id)
        if df is None:
            return Response({'error': 'Dataset not found'}, status=404)
        if not col_map:
            return Response({'error': 'Column mapping not set'}, status=400)

        result = stat.simple_linear_regression(df, col_map, predictor)
        return Response(result)


class MultipleRegressionView(APIView):
    """GET /api/regression/multiple/?dataset_id=X"""

    def get(self, request):
        dataset_id = request.query_params.get('dataset_id')
        if not dataset_id:
            return Response({'error': 'dataset_id required'}, status=400)

        df, col_map = load_dataset(dataset_id)
        if df is None:
            return Response({'error': 'Dataset not found'}, status=404)
        if not col_map:
            return Response({'error': 'Column mapping not set'}, status=400)

        result = stat.multiple_linear_regression(df, col_map)
        return Response(result)


class PredictYieldView(APIView):
    """POST /api/predict/ - Predict crop yield from input variables."""
    parser_classes = [JSONParser]

    def post(self, request):
        dataset_id = request.data.get('dataset_id')
        T_val = request.data.get('T')
        R_val = request.data.get('R')
        H_val = request.data.get('H')
        W_val = request.data.get('W')

        if not all([dataset_id, T_val is not None, R_val is not None, H_val is not None, W_val is not None]):
            return Response({'error': 'dataset_id, T, R, H, W all required'}, status=400)

        df, col_map = load_dataset(dataset_id)
        if df is None:
            return Response({'error': 'Dataset not found'}, status=404)
        if not col_map:
            return Response({'error': 'Column mapping not set'}, status=400)

        result = stat.predict_yield(df, col_map, float(T_val), float(R_val), float(H_val), float(W_val))
        return Response(result)


class ChartsDataView(APIView):
    """GET /api/charts/?dataset_id=X - Time-series, correlation matrix, box plots."""

    def get(self, request):
        dataset_id = request.query_params.get('dataset_id')
        if not dataset_id:
            return Response({'error': 'dataset_id required'}, status=400)

        df, col_map = load_dataset(dataset_id)
        if df is None:
            return Response({'error': 'Dataset not found'}, status=404)
        if not col_map:
            return Response({'error': 'Column mapping not set'}, status=400)

        result = stat.compute_charts_data(df, col_map)
        return Response(result)


class DatasetListView(APIView):
    """GET /api/datasets/ - List all uploaded datasets."""

    def get(self, request):
        datasets = Dataset.objects.all()[:10]
        data = [
            {'id': ds.id, 'name': ds.name, 'row_count': ds.row_count,
             'uploaded_at': ds.uploaded_at.isoformat(), 'has_mapping': bool(ds.column_mapping)}
            for ds in datasets
        ]
        return Response(data)
