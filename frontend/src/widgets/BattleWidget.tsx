import { Button, Card, CardContent, Chip, Divider,LinearProgress, Stack, Typography } from "@mui/material";
import { useMutation } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import ReactMarkdown from "react-markdown";
import { useNavigate } from "react-router-dom"

import { api, type BattlePayload } from "../api";
import {useAuth} from "../contexts/ContextProviders";

export default function BattleWidget({contestId}:{contestId?:number}){
  const [battle, setBattle] = useState<BattlePayload|null>(null);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState<string|null>(null);

  const { user } = useAuth();
  const nav = useNavigate();

  const load = async ()=>{
    setLoading(true);
    const params = contestId ? {contest_id: contestId}: {};
    const nextBattleResponse = await api.get(`/next_battle/`, {params});
    setBattle(nextBattleResponse.data?.pair_key ? nextBattleResponse.data : null);
    if (!nextBattleResponse.data?.pair_key) {
      setMessage(nextBattleResponse?.data?.detail ? nextBattleResponse.data.detail : "No remaining pairs for you in this contest.");
    }
    setLoading(false);
  };
  useEffect(()=>{ load(); }, [contestId]);

  const vote = useMutation({
    mutationFn: async (winner:"A"|"B"|"TIE")=>{
      if(!battle) {return;}
      return api.post("/votes/", {
        contest: battle.contest.id,
        prompt_a: battle.promptA.id,
        prompt_b: battle.promptB.id,
        pair_key: battle.pair_key,
        winner
      });
    },
    onSuccess: ()=> load()
  });

  return (
    <Stack spacing={2}>
      <Card variant="outlined">
        <CardContent>
          <Typography variant="subtitle2" color="text.secondary">Question</Typography>
          <Typography variant="h6" sx={{mt:0.5}}>{battle?.contest.title ?? "—"}</Typography>
        </CardContent>
      </Card>

      {loading && <LinearProgress/>}
      {message && <Typography color="text.secondary">{message}</Typography>}

      {battle && (
        <Stack direction={{xs:"column", md:"row"}} spacing={2}>
          <Card sx={{flex:1}}>
            <CardContent>
              <Stack direction="row" justifyContent="space-between" alignItems="center">
                <Typography variant="overline">Prompt A</Typography>
                <Chip size="small" label={`${battle.promptA.output.latency_ms} ms`} />
              </Stack>
              <Typography variant="caption" color="text.secondary">Template</Typography>
              <Typography sx={{whiteSpace:"pre-wrap", mb:1}} color="text.secondary">{battle.promptA.text}</Typography>
              <Divider sx={{my:1}}/>
              <Typography variant="caption" color="text.secondary">Answer</Typography>
              <ReactMarkdown>{battle.promptA.output.text}</ReactMarkdown>
            </CardContent>
          </Card>

          <Card sx={{flex:1}}>
            <CardContent>
              <Stack direction="row" justifyContent="space-between" alignItems="center">
                <Typography variant="overline">Prompt B</Typography>
                <Chip size="small" label={`${battle.promptB.output.latency_ms} ms`} />
              </Stack>
              <Typography variant="caption" color="text.secondary">Template</Typography>
              <Typography sx={{whiteSpace:"pre-wrap", mb:1}} color="text.secondary">{battle.promptB.text}</Typography>
              <Divider sx={{my:1}}/>
              <Typography variant="caption" color="text.secondary">Answer</Typography>
              <ReactMarkdown>{battle.promptB.output.text}</ReactMarkdown>
            </CardContent>
          </Card>
        </Stack>
      )}

      <Stack direction="row" spacing={2} sx={{mt:1}}>
        <Button size="large" variant="contained" onClick={
          ()=> user ? vote.mutate("A") : nav("/login")
        } disabled={!battle}>A is better</Button>

        <Button size="large" variant="contained" onClick={
          ()=> user ? vote.mutate("B") : nav("/login")
        } disabled={!battle}>B is better</Button>

        <Button size="large" variant="outlined" onClick={
          ()=> user ? vote.mutate("TIE") : nav("/login")
        } disabled={!battle}>It’s a tie</Button>
      </Stack>
    </Stack>
  );
}
