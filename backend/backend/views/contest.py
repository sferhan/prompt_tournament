from django.db.models import Count
from django.views.decorators.csrf import csrf_exempt
from rest_framework import viewsets
from rest_framework.decorators import action
from rest_framework.response import Response
from backend.models import Contest, Prompt, PromptModelResponse
from backend.serializers import ContestSerializer, PromptSerializer, \
    ContestListSerializer, PromptListSerializer
from backend.utilities.openai_client import generate_output
from django.conf import settings
from rest_framework.pagination import PageNumberPagination
from rest_framework import filters

class ContestViewSet(viewsets.ModelViewSet):
    queryset = Contest.objects.all().order_by("-created_at")
    serializer_class = ContestSerializer
    filter_backends = [filters.SearchFilter, filters.OrderingFilter]
    search_fields = ["title"]
    ordering_fields = ["created_at","ends_at","title"]

    def list(self, request, *args, **kwargs):
        qs = self.get_queryset().annotate(prompts_count=Count("prompts"))
        paginator = PageNumberPagination()
        page = paginator.paginate_queryset(qs, request)
        ser = ContestListSerializer(page, many=True)
        return paginator.get_paginated_response(ser.data)

    @action(detail=True, methods=["get"])
    def prompts(self, request, pk=None):
        qs = Prompt.objects.filter(contest_id=pk).order_by("-created_at")
        paginator = PageNumberPagination()
        page = paginator.paginate_queryset(qs, request)
        ser = PromptListSerializer(page, many=True)
        return paginator.get_paginated_response(ser.data)

    @csrf_exempt
    @action(detail=True, methods=["post"])
    def add_prompt(self, request, pk=None):
        user = request.user
        text = request.data.get("text","").strip()
        if not text:
            return Response({"detail":"text required"}, status=400)
        p = Prompt.objects.create(contest_id=pk, text=text, author=user)
        prompt_response, latency = generate_output(p.text, settings.MODEL)

        PromptModelResponse.objects.create(
            prompt=p,
            response_text=prompt_response,
            model=settings.MODEL,
            latency_ms=latency
        )

        ser = PromptSerializer(p)
        resp = Response(ser.data, status=201)
        return resp
