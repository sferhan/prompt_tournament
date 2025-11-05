from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from backend.models import Contest
from backend.serializers import ContestSerializer
from backend.utilities.battle import select_battle_prompts, NoMoreBattlesForUser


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