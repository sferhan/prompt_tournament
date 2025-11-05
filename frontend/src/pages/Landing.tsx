import { Box, Button, Card, CardContent,Dialog, Stack, TextField, Typography } from "@mui/material";
import { DataGrid, type GridColDef } from "@mui/x-data-grid";
import { DateTimePicker } from '@mui/x-date-pickers/DateTimePicker';
import { useQuery } from "@tanstack/react-query";
import dayjs, {Dayjs} from "dayjs";
import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";

import { api, type Contest, type Page } from "../api";
import {useAuth} from "../contexts/ContextProviders";
import BattleWidget from "../widgets/BattleWidget";

function CreateContestDialog({open,onClose}:{open:boolean;onClose:()=>void}){
  const [title,setTitle]=useState("");
  const [ends,setEnds]=useState<Dayjs>(dayjs().add(1, "day"));

  const { user } = useAuth();
  const nav = useNavigate();
  const create = async()=>{
    if (!user) {
      return nav("/login")
    }
    await api.post("/contests/", {title, ends_at:ends?.toDate().toISOString()}); onClose();
    location.reload();
  };
  return (
    <Dialog open={open} onClose={onClose}>
      <Box sx={{p:3, width:480}}>
        <Typography variant="h6">Create Contest</Typography>
        <Stack spacing={2} sx={{mt:2}}>
          <TextField label="Question / Title" value={title} onChange={e=>setTitle(e.target.value)}/>
          <DateTimePicker
            label="Ends at"
            value={ends}
            onChange={(val)=>setEnds(val!)}
            // Nice defaults:
            disablePast
            minutesStep={5}
            slotProps={{
              textField: { fullWidth: true, error: !ends, helperText: "Stored in UTC as ISO-8601" }
            }}
          />
          <Button variant="contained" onClick={create} disabled={!title || !ends}>Create</Button>
        </Stack>
      </Box>
    </Dialog>
  );
}

export default function Landing(){
  const [page,setPage]=useState(0); const [pageSize,setPageSize]=useState(10); const [q,setQ]=useState("");
  const {data, refetch, isFetching} = useQuery<Page<Contest>>({
    queryKey:["contests", page, pageSize, q],
    queryFn: async ()=> (await api.get(`/contests/?page=${page+1}&page_size=${pageSize}&search=${encodeURIComponent(q)}`)).data
  });
  useEffect(()=>{ refetch(); },[page,pageSize,q]);

  const [open,setOpen]=useState(false);
  const rows = data?.results ?? [];
  const cols = useMemo<GridColDef<Contest>[]>(()=>[
    { field:"title", headerName:"Title", flex:1, renderCell: p => <Link to={`/contest/${p.row.id}`}>{p.value}</Link> },
    { field:"prompts_count", headerName:"# Prompts", width:120 },
    { field:"ends_at", headerName:"Ends", width:220, valueGetter:p=>new Date(p).toLocaleString() },
    { field:"is_active", headerName:"Active", width:120 },
  ],[]);

  const active = rows.find(c=>c.is_active) ?? rows[0];

  const { user } = useAuth();
  const navigate = useNavigate();
  if (!user) {
    navigate("/login");
    return null;
  }

  return (
    <Stack spacing={3}>
      <Stack direction="row" justifyContent="space-between" alignItems="center">
        <Typography variant="h5">Contests</Typography>
        <Stack direction="row" spacing={1}>
          <TextField size="small" placeholder="Search contests…" value={q} onChange={e=>setQ(e.target.value)}/>
          <Button variant="contained" onClick={()=>setOpen(true)}>New Contest</Button>
        </Stack>
      </Stack>

      <Box sx={{height: 440}}>
        <DataGrid
          rows={rows} columns={cols} loading={isFetching}
          paginationMode="server"
          rowCount={data?.count ?? 0}
          pageSizeOptions={[5,10,25]}
          paginationModel={{page, pageSize}}
          onPaginationModelChange={(m)=>{ setPage(m.page); setPageSize(m.pageSize); }}
          disableRowSelectionOnClick
          sx={{borderRadius:2}}
        />
      </Box>

      {active && (
        <Card>
          <CardContent>
            <Typography variant="h6" sx={{mb:1}}>Quick Battle: {active.title}</Typography>
            <BattleWidget/>
          </CardContent>
        </Card>
      )}

      <CreateContestDialog open={open} onClose={()=>setOpen(false)}/>
    </Stack>
  );
}
