from django.urls import path
from . import views

urlpatterns = [
    path('upload/', views.UploadDataView.as_view(), name='upload'),
    path('mapping/', views.SaveMappingView.as_view(), name='mapping'),
    path('datasets/', views.DatasetListView.as_view(), name='datasets'),
    path('descriptive/', views.DescriptiveStatsView.as_view(), name='descriptive'),
    path('distributions/', views.DistributionView.as_view(), name='distributions'),
    path('probability/', views.ProbabilityView.as_view(), name='probability'),
    path('confidence/', views.ConfidenceIntervalsView.as_view(), name='confidence'),
    path('charts/', views.ChartsDataView.as_view(), name='charts'),
    path('regression/simple/', views.SimpleRegressionView.as_view(), name='regression-simple'),
    path('regression/multiple/', views.MultipleRegressionView.as_view(), name='regression-multiple'),
    path('predict/', views.PredictYieldView.as_view(), name='predict'),
]
