import random
from django.db.models import Q, Count
from django.views.decorators.csrf import csrf_exempt
from rest_framework import viewsets
from rest_framework.decorators import action, api_view, permission_classes
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from .models import Contest, Prompt, Vote, User, PromptModelResponse
from .serializers import ContestSerializer, PromptSerializer, VoteSerializer, PromptDetailSerializer, \
    ContestListSerializer, PromptListSerializer
from backend.utilities.openai_client import generate_output

from django.conf import settings
from rest_framework.views import APIView
from django.contrib.auth import authenticate, login, logout
from rest_framework.pagination import PageNumberPagination
from rest_framework import filters

from .utilities.battle import select_battle_prompts, NoMoreBattlesForUser


# --- Auth ---
class Me(APIView):
    def get(self, request):
        if request.user.is_authenticated:
            return Response({"id": request.user.id, "username": request.user.username})
        return Response({"id": None, "username": None})

class Login(APIView):
    def post(self, request):
        u = authenticate(username=request.data.get("username"), password=request.data.get("password"))
        if not u:
            return Response({"detail":"Invalid credentials"}, status=400)
        login(request, u)
        return Response({"id": u.id, "username": u.username})

class Logout(APIView):
    def post(self, request):
        logout(request)
        return Response({"ok": True})

class Signup(APIView):
    def post(self, request):
        u = request.data.get("username", "").strip()
        p = request.data.get("password", "")
        if not u or not p:
            return Response({"detail": "username and password required"}, status=400)
        if User.objects.filter(username=u).exists():
            return Response({"detail": "username already taken"}, status=400)
        user = User.objects.create_user(username=u, password=p)
        login(request, user)  # auto sign-in
        return Response({"id": user.id, "username": user.username}, status=201)


def _format_battle_data(prompt_a, prompt_b, pair_key, contest):
    prompt_a_response = prompt_a.model_responses.first()
    prompt_b_response = prompt_b.model_responses.first()

    out_a = {"text": prompt_a_response.response_text, "latency_ms": prompt_a_response.latency_ms}
    out_b = {"text": prompt_b_response.response_text, "latency_ms": prompt_b_response.latency_ms}

    payload = {
        "pair_key": pair_key,
        "contest": ContestSerializer(contest).data if contest else None,
        "promptA": {"id": prompt_a.id, "text": prompt_a.text, "output": out_a},
        "promptB": {"id": prompt_b.id, "text": prompt_b.text, "output": out_b},
    }
    return payload

@api_view(["GET"])
@permission_classes([IsAuthenticated])
def next_battle(request):
    contest_id = request.query_params.get("contest_id")
    contest = None
    if contest_id:
        contest = Contest.objects.filter(id=contest_id).first()
        if not contest:
            return Response({"detail":"Contest not found"}, status=404)

    try:
        prompt_a, prompt_b, pair_key = select_battle_prompts(request.user, contest)
    except NoMoreBattlesForUser:
        return Response({"detail":"No remaining battles for you"}, status=200)

    contest = prompt_a.contest
    return Response(_format_battle_data(prompt_a, prompt_b, pair_key, contest))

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

    @action(detail=True, methods=["get"])
    def next_battle(self, request, pk=None):
        """Pick an unseen pair for this user in this contest and return outputs"""
        contest = self.get_object()
        user = request.user
        prompts = list(contest.prompts.all())
        if len(prompts) < 2:
            return Response({"detail":"No remaining battles for you"}, status=200)

        # build all pairs
        pairs = []
        for i in range(len(prompts)):
            for j in range(i+1, len(prompts)):
                a, b = prompts[i], prompts[j]
                pair_key = f"{min(a.id,b.id)}_{max(a.id,b.id)}"
                seen = Vote.objects.filter(contest=contest, pair_key=pair_key, voter=user).exists()
                if not seen:
                    pairs.append((a,b,pair_key))

        if not pairs:
            return Response({"detail":"No remaining battles for you"}, status=200)

        a,b,pair_key = random.choice(pairs)

        # generate/cached outputs
        prompt_a_response = a.model_responses.first()
        prompt_b_response = b.model_responses.first()

        outA = {"text": prompt_a_response.response_text, "latency_ms": prompt_a_response.latency_ms}
        outB = {"text": prompt_b_response.response_text, "latency_ms": prompt_b_response.latency_ms}

        payload = {
            "pair_key": pair_key,
            "contest_id": contest.id,
            "question": contest.title,
            "promptA": {"id": a.id, "text": a.text, "output": outA},
            "promptB": {"id": b.id, "text": b.text, "output": outB},
        }
        resp = Response(payload)
        gid = getattr(request, "_guest_cookie", None)
        if gid: resp.set_cookie("guest_id", gid)
        return resp

    @action(detail=True, methods=["get"])
    def leaderboard(self, request, pk=None):
        """Simple win-rate leaderboard"""
        contest = self.get_object()
        rows = []
        for p in contest.prompts.all():
            wins = Vote.objects.filter(contest=contest, winner__in=["A","B"]).filter(Q(prompt_a=p, winner="A") | Q(prompt_b=p, winner="B")).count()
            losses = Vote.objects.filter(contest=contest, winner__in=["A","B"]).filter(Q(prompt_a=p, winner="B") | Q(prompt_b=p, winner="A")).count()
            ties = Vote.objects.filter(contest=contest, winner="TIE").filter(Q(prompt_a=p) | Q(prompt_b=p)).count()
            total = wins + losses + ties
            win_rate = (wins/total) if total else 0.0
            rows.append({"prompt_id": p.id, "text": p.text[:120], "wins": wins, "losses": losses, "ties": ties, "win_rate": win_rate})
        rows.sort(key=lambda r: r["win_rate"], reverse=True)
        return Response(rows)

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

class PromptViewSet(viewsets.ReadOnlyModelViewSet):
    queryset = Prompt.objects.order_by("-created_at").all()
    def get_serializer_class(self):
        if self.action == "retrieve":
            return PromptDetailSerializer
        return PromptSerializer
