from rest_framework import viewsets
from rest_framework.response import Response
from backend.models import Vote
from backend.serializers import VoteSerializer

class VoteViewSet(viewsets.ModelViewSet):
    queryset = Vote.objects.all().order_by("-created_at")
    serializer_class = VoteSerializer

    def create(self, request, *args, **kwargs):
        user = request.user
        data = request.data.copy()
        data["voter"] = user.id

        # Enforce single vote per user per pair per contest
        exists = Vote.objects.filter(contest_id=data["contest"], pair_key=data["pair_key"], voter=user).exists()
        if exists:
            return Response({"detail":"You already voted on this pair"}, status=400)

        ser = self.get_serializer(data=data)
        ser.is_valid(raise_exception=True)
        self.perform_create(ser)
        resp = Response(ser.data, status=201)
        gid = getattr(request, "_guest_cookie", None)
        if gid: resp.set_cookie("guest_id", gid)
        return resp