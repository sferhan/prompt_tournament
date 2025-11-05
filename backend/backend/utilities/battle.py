from backend.models import Contest, Vote
from django.utils import timezone
import random


class NoMoreBattlesForUser(Exception):
    pass


def select_battle_prompts(user, contest = None):
    """Select two prompts for a battle that the user hasn't voted on yet.
    If contest is None, select from all active contests.
    Returns (prompt_a, prompt_b) or (None, None) if no battles available.
    """
    if contest is None:
        contests = Contest.objects.filter(ends_at__gt=timezone.now())
    else:
        contests = [contest]

    for contest in contests:
        prompts = list(contest.prompts.all())
        if len(prompts) < 2:
            continue

        # build all pairs
        pairs = []
        for i in range(len(prompts)):
            for j in range(i+1, len(prompts)):
                a, b = prompts[i], prompts[j]
                pair_key = f"{min(a.id,b.id)}_{max(a.id,b.id)}"
                seen = Vote.objects.filter(contest=contest, pair_key=pair_key, voter=user).exists()
                if not seen:
                    pairs.append((a,b, pair_key))

        if pairs:
            return random.choice(pairs)

    raise NoMoreBattlesForUser("No battles available")