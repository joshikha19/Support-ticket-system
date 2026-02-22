"""
Serializer for the Ticket model.
"""
from rest_framework import serializers
from .models import Ticket


class TicketSerializer(serializers.ModelSerializer):
    """Serializes all Ticket fields. created_at is read-only."""

    class Meta:
        model = Ticket
        fields = [
            "id",
            "title",
            "description",
            "category",
            "priority",
            "status",
            "created_by",
            "created_at",
        ]
        read_only_fields = ["id", "created_by", "created_at"]
