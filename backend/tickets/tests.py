"""
Unit tests for the tickets API.
"""
from unittest.mock import patch
from django.test import TestCase
from rest_framework.test import APIClient
from rest_framework import status
from .models import Ticket


class TicketModelTests(TestCase):
    """Test Ticket model creation and constraints."""

    def test_create_ticket(self):
        ticket = Ticket.objects.create(
            title="Test ticket",
            description="A test description",
            category="billing",
            priority="high",
        )
        self.assertEqual(ticket.status, "open")
        self.assertEqual(str(ticket), f"[High] Test ticket (Open)")

    def test_default_ordering(self):
        t1 = Ticket.objects.create(title="First", description="d", category="general", priority="low")
        t2 = Ticket.objects.create(title="Second", description="d", category="general", priority="low")
        tickets = list(Ticket.objects.all())
        self.assertEqual(tickets[0].id, t2.id)  # Newest first


class TicketAPITests(TestCase):
    """Test API endpoints."""

    def setUp(self):
        self.client = APIClient()

    def test_create_ticket(self):
        data = {
            "title": "Login broken",
            "description": "Cannot log in",
            "category": "account",
            "priority": "critical",
        }
        response = self.client.post("/api/tickets/", data, format="json")
        self.assertEqual(response.status_code, status.HTTP_201_CREATED)
        self.assertEqual(response.data["status"], "open")

    def test_list_tickets(self):
        Ticket.objects.create(title="T1", description="d", category="general", priority="low")
        response = self.client.get("/api/tickets/")
        self.assertEqual(response.status_code, status.HTTP_200_OK)

    def test_patch_ticket_status(self):
        ticket = Ticket.objects.create(title="T", description="d", category="general", priority="low")
        response = self.client.patch(f"/api/tickets/{ticket.id}/", {"status": "resolved"}, format="json")
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(response.data["status"], "resolved")

    def test_filter_by_category(self):
        Ticket.objects.create(title="T1", description="d", category="billing", priority="low")
        Ticket.objects.create(title="T2", description="d", category="technical", priority="low")
        response = self.client.get("/api/tickets/?category=billing")
        self.assertEqual(response.status_code, status.HTTP_200_OK)

    def test_search(self):
        Ticket.objects.create(title="Payment issue", description="Card declined", category="billing", priority="high")
        response = self.client.get("/api/tickets/?search=payment")
        self.assertEqual(response.status_code, status.HTTP_200_OK)


class StatsAPITests(TestCase):
    """Test the stats endpoint."""

    def setUp(self):
        self.client = APIClient()

    def test_empty_stats(self):
        response = self.client.get("/api/tickets/stats/")
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(response.data["total_tickets"], 0)
        self.assertEqual(response.data["avg_tickets_per_day"], 0)

    def test_stats_with_data(self):
        Ticket.objects.create(title="T1", description="d", category="billing", priority="high")
        Ticket.objects.create(title="T2", description="d", category="billing", priority="low")
        Ticket.objects.create(title="T3", description="d", category="technical", priority="high", status="resolved")
        response = self.client.get("/api/tickets/stats/")
        data = response.data
        self.assertEqual(data["total_tickets"], 3)
        self.assertEqual(data["open_tickets"], 2)
        self.assertIn("billing", data["category_breakdown"])
        self.assertIn("high", data["priority_breakdown"])


class ClassifyAPITests(TestCase):
    """Test the classify endpoint."""

    def setUp(self):
        self.client = APIClient()

    def test_classify_empty_description(self):
        response = self.client.post("/api/tickets/classify/", {"description": ""}, format="json")
        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)

    @patch("tickets.llm_service.classify_ticket")
    def test_classify_success(self, mock_classify):
        mock_classify.return_value = {"suggested_category": "billing", "suggested_priority": "high"}
        response = self.client.post("/api/tickets/classify/", {"description": "My invoice is wrong"}, format="json")
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(response.data["suggested_category"], "billing")

    @patch("tickets.llm_service.classify_ticket")
    def test_classify_fallback(self, mock_classify):
        mock_classify.return_value = {"suggested_category": None, "suggested_priority": None}
        response = self.client.post("/api/tickets/classify/", {"description": "Something broke"}, format="json")
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertIsNone(response.data["suggested_category"])
