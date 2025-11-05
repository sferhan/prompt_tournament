from rest_framework import viewsets
from backend.models import Prompt
from backend.serializers import PromptSerializer, PromptDetailSerializer

class PromptViewSet(viewsets.ReadOnlyModelViewSet):
    queryset = Prompt.objects.order_by("-created_at").all()
    def get_serializer_class(self):
        if self.action == "retrieve":
            return PromptDetailSerializer
        return PromptSerializer
