"""
Views for the tickets API.

Endpoints:
    POST   /api/tickets/           — Create a new ticket
    GET    /api/tickets/           — List tickets (newest first, filterable)
    PATCH  /api/tickets/<id>/      — Partially update a ticket
    GET    /api/tickets/stats/     — Aggregated statistics (DB-level)
    POST   /api/tickets/classify/  — LLM-powered classification
"""
from rest_framework import viewsets, status, filters
from rest_framework.decorators import action
from rest_framework.response import Response
from django_filters.rest_framework import DjangoFilterBackend
from django.db.models import Count, Avg
from django.db.models.functions import TruncDate

from .models import Ticket
from .serializers import TicketSerializer
from .filters import TicketFilter
from .llm_service import classify_ticket


class TicketViewSet(viewsets.ModelViewSet):
    """
    ViewSet providing CRUD + stats + classify for support tickets.
    """

    queryset = Ticket.objects.all().order_by("-created_at")
    serializer_class = TicketSerializer
    http_method_names = ["get", "post", "patch", "head", "options"]

    # Filtering & search
    filter_backends = [DjangoFilterBackend, filters.SearchFilter, filters.OrderingFilter]
    filterset_class = TicketFilter
    search_fields = ["title", "description"]
    ordering_fields = ["created_at", "priority", "status"]
    ordering = ["-created_at"]

    def perform_create(self, serializer):
        serializer.save(created_by=self.request.user)

    # ------------------------------------------------------------------
    # GET /api/tickets/stats/
    # ------------------------------------------------------------------
    @action(detail=False, methods=["get"], url_path="stats")
    def stats(self, request):
        """
        Return aggregated ticket statistics using Django ORM only.
        No Python loops — everything computed at the database level.
        """
        qs = Ticket.objects.all()

        # Total and open counts
        total_tickets = qs.count()
        open_tickets = qs.filter(status=Ticket.STATUS_OPEN).count()

        # Average tickets per day using TruncDate
        # Group by date, count per day, then average those counts
        daily_counts = (
            qs.annotate(date=TruncDate("created_at"))
            .values("date")
            .annotate(count=Count("id"))
        )
        avg_per_day_result = daily_counts.aggregate(avg=Avg("count"))
        avg_tickets_per_day = round(avg_per_day_result["avg"] or 0, 2)

        # Priority breakdown
        priority_breakdown = dict(
            qs.values_list("priority")
            .annotate(count=Count("id"))
            .values_list("priority", "count")
        )

        # Category breakdown
        category_breakdown = dict(
            qs.values_list("category")
            .annotate(count=Count("id"))
            .values_list("category", "count")
        )

        return Response(
            {
                "total_tickets": total_tickets,
                "open_tickets": open_tickets,
                "avg_tickets_per_day": avg_tickets_per_day,
                "priority_breakdown": priority_breakdown,
                "category_breakdown": category_breakdown,
            }
        )

    # ------------------------------------------------------------------
    # POST /api/tickets/classify/
    # ------------------------------------------------------------------
    @action(detail=False, methods=["post"], url_path="classify")
    def classify(self, request):
        """
        Accept a ticket description and return LLM-suggested category & priority.
        Returns null values if LLM is unavailable.
        """
        description = request.data.get("description", "")
        if not description or not description.strip():
            return Response(
                {"error": "description is required."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        result = classify_ticket(description)
        return Response(result, status=status.HTTP_200_OK)
