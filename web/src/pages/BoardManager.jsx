import { useEffect, useState } from 'react';
import supabase from '@/lib/supabaseClient';
import TopBar from '@/components/layout/TopBar';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Layers, Plus, Pencil, Trash2, Copy, Grid3X3, ChevronRight, Zap } from 'lucide-react';

export default function BoardManager() {
  const [participants, setParticipants] = useState([]);
  const [selectedParticipant, setSelectedParticipant] = useState(null);
  const [boards, setBoards] = useState([]);
  const [selectedBoard, setSelectedBoard] = useState(null);
  const [cells, setCells] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showAddCell, setShowAddCell] = useState(false);
  const [cellForm, setCellForm] = useState({ label: '', emoji: '', color: '#4F8EF7', order_index: 0 });
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    fetchParticipants();
  }, []);

  useEffect(() => {
    if (!selectedParticipant) return;
    fetchBoards(selectedParticipant.id);
  }, [selectedParticipant]);

  useEffect(() => {
    if (!selectedBoard) return;
    fetchCells(selectedBoard.id);
    const sub = supabase
      .channel(`board-${selectedBoard.id}`)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'cells', filter: `board_id=eq.${selectedBoard.id}` }, () => fetchCells(selectedBoard.id))
      .subscribe();
    return () => supabase.removeChannel(sub);
  }, [selectedBoard]);

  const fetchParticipants = async () => {
    const { data } = await supabase.from('profiles').select('id, full_name').eq('role', 'participant').order('full_name');
    setParticipants(data || []);
    setLoading(false);
  };

  const fetchBoards = async (participantId) => {
    const { data } = await supabase.from('boards').select('*').eq('user_id', participantId).order('created_at');
    setBoards(data || []);
    setSelectedBoard(data?.[0] || null);
  };

  const fetchCells = async (boardId) => {
    const { data } = await supabase.from('cells').select('*').eq('board_id', boardId).order('order_index');
    setCells(data || []);
  };

  const addCell = async () => {
    setSaving(true);
    await supabase.from('cells').insert({ ...cellForm, board_id: selectedBoard.id, order_index: cells.length });
    setSaving(false);
    setShowAddCell(false);
    setCellForm({ label: '', emoji: '', color: '#4F8EF7', order_index: 0 });
  };

  const deleteCell = async (id) => {
    await supabase.from('cells').delete().eq('id', id);
  };

  const addBoard = async () => {
    if (!selectedParticipant) return;
    const { data } = await supabase.from('boards').insert({ name: 'New Board', user_id: selectedParticipant.id }).select().single();
    if (data) { setBoards(b => [...b, data]); setSelectedBoard(data); }
  };

  return (
    <div className="flex-1 overflow-auto">
      <TopBar title="Board Manager" subtitle="Edit symbol boards — changes sync instantly to the mobile app" />
      <div className="p-6 max-w-7xl mx-auto animate-fade-in">

        <div className="flex items-center gap-2 mb-1 text-xs text-muted-foreground">
          <Zap className="w-3 h-3 text-green-500" />
          Real-time sync active — changes appear on participant's device within seconds
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-4 gap-6 mt-4">
          {/* Participant selector */}
          <div className="space-y-2">
            <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">Participants</p>
            {loading ? (
              Array(4).fill(0).map((_, i) => <div key={i} className="h-10 bg-muted rounded-lg animate-pulse" />)
            ) : participants.map(p => (
              <button
                key={p.id}
                onClick={() => setSelectedParticipant(p)}
                className={`w-full text-left px-3 py-2.5 rounded-lg text-sm font-medium transition-colors flex items-center justify-between ${selectedParticipant?.id === p.id ? 'bg-primary text-primary-foreground' : 'hover:bg-muted text-foreground'}`}
              >
                <span>{p.full_name}</span>
                <ChevronRight className="w-3.5 h-3.5 opacity-60" />
              </button>
            ))}
          </div>

          {/* Board list */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">Boards</p>
              {selectedParticipant && (
                <Button variant="ghost" size="icon" className="h-6 w-6" onClick={addBoard}><Plus className="w-3.5 h-3.5" /></Button>
              )}
            </div>
            {!selectedParticipant ? (
              <p className="text-xs text-muted-foreground py-4">Select a participant first</p>
            ) : boards.length === 0 ? (
              <div className="py-6 text-center">
                <p className="text-xs text-muted-foreground">No boards yet</p>
                <Button size="sm" variant="outline" className="mt-2 text-xs h-7" onClick={addBoard}>Create Board</Button>
              </div>
            ) : boards.map(b => (
              <button
                key={b.id}
                onClick={() => setSelectedBoard(b)}
                className={`w-full text-left px-3 py-2.5 rounded-lg text-sm font-medium transition-colors flex items-center gap-2 ${selectedBoard?.id === b.id ? 'bg-primary/10 text-primary border border-primary/20' : 'hover:bg-muted text-foreground'}`}
              >
                <Grid3X3 className="w-3.5 h-3.5 flex-shrink-0" />
                <span className="truncate">{b.name || 'Untitled Board'}</span>
              </button>
            ))}
          </div>

          {/* Cell grid */}
          <div className="lg:col-span-2">
            {!selectedBoard ? (
              <div className="h-80 flex items-center justify-center text-center text-muted-foreground border-2 border-dashed border-border rounded-xl">
                <div>
                  <Layers className="w-10 h-10 mx-auto mb-2 opacity-30" />
                  <p className="text-sm">Select a board to edit its symbols</p>
                </div>
              </div>
            ) : (
              <Card className="border-border/50">
                <CardHeader className="pb-3 flex flex-row items-center justify-between">
                  <CardTitle className="text-sm font-semibold">{selectedBoard.name} — {cells.length} symbols</CardTitle>
                  <Button size="sm" className="h-7 text-xs gap-1" onClick={() => setShowAddCell(true)}>
                    <Plus className="w-3.5 h-3.5" /> Add Symbol
                  </Button>
                </CardHeader>
                <CardContent>
                  {cells.length === 0 ? (
                    <div className="py-10 text-center text-muted-foreground">
                      <Grid3X3 className="w-8 h-8 mx-auto mb-2 opacity-30" />
                      <p className="text-sm">No symbols yet</p>
                    </div>
                  ) : (
                    <div className="grid grid-cols-4 sm:grid-cols-5 gap-3">
                      {cells.map(cell => (
                        <div
                          key={cell.id}
                          className="group relative flex flex-col items-center justify-center rounded-xl p-3 text-white text-center aspect-square transition-transform hover:scale-105"
                          style={{ backgroundColor: cell.color || '#4F8EF7' }}
                        >
                          <span className="text-2xl">{cell.emoji || '🔤'}</span>
                          <span className="text-[10px] font-medium mt-1 leading-tight truncate w-full text-center">{cell.label}</span>
                          <button
                            onClick={() => deleteCell(cell.id)}
                            className="absolute top-1 right-1 w-5 h-5 rounded-full bg-black/30 text-white opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center"
                          >
                            <Trash2 className="w-2.5 h-2.5" />
                          </button>
                        </div>
                      ))}
                      <button
                        onClick={() => setShowAddCell(true)}
                        className="flex flex-col items-center justify-center rounded-xl border-2 border-dashed border-border aspect-square hover:border-primary hover:bg-primary/5 transition-colors text-muted-foreground hover:text-primary"
                      >
                        <Plus className="w-5 h-5" />
                        <span className="text-[10px] mt-1">Add</span>
                      </button>
                    </div>
                  )}
                </CardContent>
              </Card>
            )}
          </div>
        </div>
      </div>

      <Dialog open={showAddCell} onOpenChange={setShowAddCell}>
        <DialogContent className="max-w-sm">
          <DialogHeader><DialogTitle>Add Symbol</DialogTitle></DialogHeader>
          <div className="space-y-3 mt-2">
            <div>
              <label className="text-xs font-medium block mb-1">Label</label>
              <Input value={cellForm.label} onChange={e => setCellForm(f => ({ ...f, label: e.target.value }))} placeholder="e.g. I want water" className="h-9" />
            </div>
            <div>
              <label className="text-xs font-medium block mb-1">Emoji / Symbol</label>
              <Input value={cellForm.emoji} onChange={e => setCellForm(f => ({ ...f, emoji: e.target.value }))} placeholder="💧" className="h-9" />
            </div>
            <div>
              <label className="text-xs font-medium block mb-1">Background Color</label>
              <input type="color" value={cellForm.color} onChange={e => setCellForm(f => ({ ...f, color: e.target.value }))} className="w-full h-9 rounded-md border border-input cursor-pointer" />
            </div>
            <div className="flex gap-2 pt-2">
              <Button variant="outline" className="flex-1 h-9" onClick={() => setShowAddCell(false)}>Cancel</Button>
              <Button className="flex-1 h-9" onClick={addCell} disabled={saving || !cellForm.label}>
                {saving ? 'Adding...' : 'Add Symbol'}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}