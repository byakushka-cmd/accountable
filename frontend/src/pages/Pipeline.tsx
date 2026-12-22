import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { api } from "../api";
import { useLoad } from "../lib/load";
import { moveDeal } from "../lib/pipeline";
import type {
  Contact,
  Deal,
  Meta,
  Organization,
  PipelineBoard as Board,
  Stage,
} from "../lib/types";
import { DealForm } from "../ui/DealForm";
import { NoServer } from "../ui/NoServer";
import { PipelineBoard } from "../ui/PipelineBoard";

export function Pipeline() {
  const navigate = useNavigate();
  const boardLoad = useLoad(() => api.get<Board>("/api/pipeline"));
  const orgsLoad = useLoad(() => api.get<Organization[]>("/api/organizations"));
  const contactsLoad = useLoad(() => api.get<Contact[]>("/api/contacts"));
  const metaLoad = useLoad(() => api.get<Meta>("/api/meta"));
  const [adding, setAdding] = useState<Stage | null>(null);

  if (boardLoad.unreachable) return <NoServer />;
  if (
    !boardLoad.data ||
    !orgsLoad.data ||
    !contactsLoad.data ||
    !metaLoad.data
  ) {
    return <p className="muted">Loading pipeline.</p>;
  }

  return (
    <>
      <PipelineBoard
        board={boardLoad.data}
        onOpen={(deal: Deal) => navigate(`/deals/${deal.id}`)}
        onAdd={(stage) => setAdding(stage)}
        onMove={async (dealId, stage, position) => {
          const previous = boardLoad.data;
          if (!previous) {
            return;
          }
          boardLoad.setData(moveDeal(previous, dealId, stage, position));
          try {
            await api.patch(`/api/deals/${dealId}/move`, { stage, position });
            await boardLoad.reload();
          } catch {
            boardLoad.setData(previous);
            await boardLoad.reload();
          }
        }}
      />
      {adding ? (
        <DealForm
          organizations={orgsLoad.data}
          contacts={contactsLoad.data}
          lockedStage={adding}
          today={metaLoad.data.today}
          onClose={() => setAdding(null)}
          onSave={async (payload) => {
            await api.post("/api/deals", { ...payload, stage: adding });
            setAdding(null);
            await boardLoad.reload();
          }}
        />
      ) : null}
    </>
  );
}
