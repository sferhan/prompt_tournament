import { useParams, useNavigate } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { api, type Contest, type Page, type Prompt } from "../api";
import {Stack, Typography, Card, CardContent, TextField, Button, Box, Dialog} from "@mui/material";
import { DataGrid, type GridColDef } from "@mui/x-data-grid";
import { useMemo, useState } from "react";
import BattleWidget from "../widgets/BattleWidget";
import {useAuth} from "../contexts/ContextProviders";

function CreatePromptDialog({open,onClose,contestId}:{open:boolean;onClose:()=>void,contestId:string}){
  const [text,setText]=useState("");

  const { user } = useAuth();
  const nav = useNavigate();

  const create = async()=>{
    if (!user) { return nav("/login"); }
    await api.post(`/contests/${contestId}/add_prompt/`, {text}); onClose();
    setText("");
    location.reload();
  };
  return (
    <Dialog open={open} onClose={onClose}>
      <Box sx={{p:3, width:480}}>
        <Typography variant="h6">Submit a new prompt</Typography>
        <Stack spacing={2} sx={{mt:2}}>
          <TextField
              multiline
              label="Prompt Text" value={text}
              onChange={e=>setText(e.target.value)}
              placeholder="Write your prompt template here…"
          />
          <Button variant="contained" onClick={create} disabled={!text.trim()}>Create</Button>
        </Stack>
      </Box>
    </Dialog>
  );
}

export default function ContestPage(){
  const {id} = useParams();
  const contestId = Number(id);
  const {data: contest} = useQuery<Contest>({queryKey:["contest",id], queryFn: async()=> (await api.get(`/contests/${id}/`)).data});

  const [q,setQ]=useState("");
  const [page,setPage]=useState(0);
  const [pageSize,setPageSize]=useState(10);
  const {data, isFetching} = useQuery<Page<Prompt>>({
    queryKey:["prompts",id,page,pageSize,q],
    queryFn: async()=> (await api.get(`/contests/${id}/prompts/?page=${page+1}&page_size=${pageSize}&search=${encodeURIComponent(q)}`)).data
  });

  const [openCreatePromptDialog, setOpenCreatePromptDialog] = useState(false);

  const cols = useMemo<GridColDef<Prompt>[]>(()=>[
    { field:"id", headerName:"#", width:70 },
    { field:"text", headerName:"Prompt", flex:1 },
    { field:"votes", headerName:"Votes", width:120 },
    { field:"created_at", headerName:"Added", width:200, valueGetter:p=>new Date(p).toLocaleString() },
  ],[]);
  return (
    <Stack spacing={3}>
      <Stack spacing={0.5}>
        <Typography variant="h5">{contest?.title}</Typography>
        <Typography variant="body2" color="text.secondary">Ends: {contest && new Date(contest.ends_at).toLocaleString()}</Typography>
      </Stack>

      <Stack direction={{xs:"column", md:"row"}} spacing={2}>
        <Card sx={{flex:1}}>
          <CardContent>
            <Typography variant="h6">Prompts</Typography>
            <Stack direction="row" spacing={1} sx={{my:1}}>
              <TextField size="small" placeholder="Search prompts…" value={q} onChange={e=>setQ(e.target.value)}/>
              <Button variant={"contained"} onClick={() => setOpenCreatePromptDialog(true)}>Submit Prompt</Button>
            </Stack>
            <Box sx={{height: 420}}>
              <DataGrid
                rows={data?.results ?? []}
                getRowId={(row) => row.id}
                columns={cols}
                loading={isFetching}
                paginationMode="server"
                rowCount={data?.count ?? 0}
                paginationModel={{page, pageSize}}
                onPaginationModelChange={(m)=>{ setPage(m.page); setPageSize(m.pageSize); }}
                pageSizeOptions={[5,10,25]}
                disableRowSelectionOnClick
              />
            </Box>
          </CardContent>
        </Card>
      </Stack>

      <Stack direction={{xs:"column", md:"row"}} spacing={2}>
        <Card sx={{flex:1}}>
          <CardContent>
            <Typography variant="h6">Tournament</Typography>
            <BattleWidget contestId={contestId}/>
          </CardContent>
        </Card>
      </Stack>
      <CreatePromptDialog
          open={openCreatePromptDialog}
          onClose={() => setOpenCreatePromptDialog(false) }
          contestId={id!}
      />
    </Stack>
  );
}
