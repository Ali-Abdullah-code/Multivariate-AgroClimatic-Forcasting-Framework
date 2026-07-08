from django.db import models


class Dataset(models.Model):
    """Model to store uploaded dataset file reference."""
    name = models.CharField(max_length=255)
    file_path = models.CharField(max_length=1024)
    column_mapping = models.JSONField(default=dict)  # maps T, R, H, W, Y to actual column names
    uploaded_at = models.DateTimeField(auto_now_add=True)
    row_count = models.IntegerField(default=0)

    def __str__(self):
        return f"Dataset {self.id}: {self.name} ({self.row_count} rows)"

    class Meta:
        ordering = ['-uploaded_at']
