"""
django-filter FilterSet for Ticket model.
"""
import django_filters
from .models import Ticket


class TicketFilter(django_filters.FilterSet):
    """Allows filtering tickets by category, priority, and status."""

    class Meta:
        model = Ticket
        fields = {
            "category": ["exact"],
            "priority": ["exact"],
            "status": ["exact"],
        }
