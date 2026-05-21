import { useEffect, useState } from 'react';
import supabase from '@/lib/supabaseClient';
import { useVocaAuth } from '@/context/AuthContext';
import { logAction } from '@/lib/auditLog';
import Layout from '../components/vocalink/Layout';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import {
  LayoutGrid, Plus, Pencil, Trash2, Save, X, Zap } from
'lucide-react';

function CellTile({ cell, onEdit, onDelete }) {
  return (
    <div
      className="ios-press relative group rounded-2xl border border-border hover:border-primary/50 bg-card p-2.5 cursor-pointer shadow-[0_1px_4px_rgba(0,0,0,0.04)]"
      style={{ background: cell.background_color || undefined }}>
      
      {cell.image_url ?
      <img src={cell.image_url} alt={cell.label} className="w-full aspect-square object-cover rounded-xl mb-2" /> :

      <div
        className="w-full aspect-square rounded-xl mb-2 flex items-center justify-center text-2xl border border-border/50"
        style={{ background: cell.background_color || 'hsl(var(--card-elevated))' }}>
        
          {cell.emoji || '◆'}
        </div>
      }
      <p className="text-[11px] font-semibold text-center text-foreground truncate">{cell.label || 'Symbol'}</p>

      <div className="absolute top-1 right-1 hidden group-hover:flex gap-0.5">
        <button onClick={(e) => {e.stopPropagation();onEdit(cell);}}
        className="ios-press w-6 h-6 rounded-lg bg-card-elevated border border-border flex items-center justify-center hover:bg-primary hover:text-white hover:border-primary transition-colors">
          <Pencil className="w-2.5 h-2.5" />
        </button>
        <button onClick={(e) => {e.stopPropagation();onDelete(cell.id);}}
        className="ios-press w-6 h-6 rounded-lg bg-card-elevated border border-border flex items-center justify-center hover:bg-destructive hover:text-white hover:border-destructive transition-colors">
          <Trash2 className="w-2.5 h-2.5" />
        </button>
      </div>
    </div>);

}

export default function VocaBoardManager() {
  const { user } = useVocaAuth();
  const [participants, setParticipants] = useState([]);
  const [selectedPart, setSelectedPart] = useState(null);
  const [boards, setBoards] = useState([]);
  const [selectedBoard, setSelectedBoard] = useState(null);
  const [cells, setCells] = useState([]);
  const [loading, setLoading] = useState(false);
  const [editingCell, setEditingCell] = useState(null);
  const [newBoardName, setNewBoardName] = useState('');
  const [showNewBoard, setShowNewBoard] = useState(false);

  useEffect(() => {
    supabase.from('profiles').select('id, full_name, display_name').
    eq('user_type', 'participant').
    then(({ data }) => setParticipants(data || []));
  }, []);

  useEffect(() => {
    if (!selectedPart) return;
    fetchBoards(selectedPart);
    const channel = supabase.channel(`boards-${selectedPart}`).
    on('postgres_changes', { event: '*', schema: 'public', table: 'boards', filter: `user_id=eq.${selectedPart}` },
    () => fetchBoards(selectedPart)).
    subscribe();
    return () => supabase.removeChannel(channel);
  }, [selectedPart]);

  useEffect(() => {
    if (!selectedBoard) return;
    fetchCells(selectedBoard);
    const channel = supabase.channel(`cells-${selectedBoard}`).
    on('postgres_changes', { event: '*', schema: 'public', table: 'cells', filter: `board_id=eq.${selectedBoard}` },
    () => fetchCells(selectedBoard)).
    subscribe();
    return () => supabase.removeChannel(channel);
  }, [selectedBoard]);

  async function fetchBoards(userId) {
    const { data } = await supabase.from('boards').select('*').eq('user_id', userId).order('created_at');
    setBoards(data || []);
    if (data?.length > 0 && !selectedBoard) setSelectedBoard(data[0].id);
  }

  async function fetchCells(boardId) {
    setLoading(true);
    const { data } = await supabase.from('cells').select('*').eq('board_id', boardId).order('position');
    setCells(data || []);
    setLoading(false);
  }

  async function createBoard() {
    if (!newBoardName.trim() || !selectedPart) return;
    const { data } = await supabase.from('boards').insert({
      user_id: selectedPart, name: newBoardName.trim(), created_at: new Date().toISOString()
    }).select().single();
    if (data) {
      setBoards((prev) => [...prev, data]);
      setSelectedBoard(data.id);
      setNewBoardName('');
      setShowNewBoard(false);
      await logAction({ action: 'CREATE_BOARD', entity: 'boards', entityId: data.id, participantId: selectedPart, carerId: user?.id, carerEmail: user?.email });
    }
  }

  async function saveCell() {
    if (!editingCell) return;
    if (editingCell.id) {
      await supabase.from('cells').update({
        label: editingCell.label, emoji: editingCell.emoji,
        background_color: editingCell.background_color, tts_text: editingCell.tts_text
      }).eq('id', editingCell.id);
      await logAction({ action: 'UPDATE_CELL', entity: 'cells', entityId: editingCell.id, participantId: selectedPart, carerId: user?.id, carerEmail: user?.email });
    } else {
      await supabase.from('cells').insert({
        board_id: selectedBoard, label: editingCell.label, emoji: editingCell.emoji,
        background_color: editingCell.background_color, tts_text: editingCell.tts_text,
        position: cells.length, created_at: new Date().toISOString()
      });
      await logAction({ action: 'CREATE_CELL', entity: 'cells', entityId: selectedBoard, participantId: selectedPart, carerId: user?.id, carerEmail: user?.email });
    }
    setEditingCell(null);
  }

  async function deleteCell(cellId) {
    if (!window.confirm('Remove this symbol from the board?')) return;
    await supabase.from('cells').delete().eq('id', cellId);
    await logAction({ action: 'DELETE_CELL', entity: 'cells', entityId: cellId, participantId: selectedPart, carerId: user?.id, carerEmail: user?.email });
  }

  const selectedParticipant = participants.find((p) => p.id === selectedPart);
  const selectedBoardObj = boards.find((b) => b.id === selectedBoard);

  return (
    <Layout>
      <div className="flex h-full overflow-hidden">
        {/* Participants sidebar */}
        <div className="w-56 bg-card border-r border-border flex flex-col shrink-0">
          <div className="px-4 py-3 border-b border-border">
            <p className="text-[10px] font-bold text-muted-foreground uppercase tracking-[0.1em]">Participants</p>
          </div>
          <div className="flex-1 overflow-y-auto p-1.5 space-y-0.5">
            {participants.map((p) =>
            <button
              key={p.id}
              onClick={() => {setSelectedPart(p.id);setSelectedBoard(null);}}
              className={`ios-press w-full flex items-center gap-2.5 px-2.5 py-2 rounded-xl text-[13px]
                  ${selectedPart === p.id ?
              'bg-primary/10 text-primary font-semibold' :
              'hover:bg-accent text-muted-foreground'}`}>
              
                <div className={`w-7 h-7 rounded-full bg-gradient-to-br from-primary to-primary-hover flex items-center justify-center text-white text-[11px] font-bold shrink-0 shadow-[0_1px_4px_rgba(0,0,0,0.12)]`}>
                  {(p.full_name || p.display_name || 'P').charAt(0).toUpperCase()}
                </div>
                <span className="truncate font-medium">{p.full_name || p.display_name}</span>
              </button>
            )}
          </div>
        </div>

        {/* Main content */}
        <div className="flex-1 flex flex-col overflow-hidden">
          {!selectedPart ?
          <div className="flex-1 flex items-center justify-center text-center p-8 mb-2">
              <div>
                <LayoutGrid className="w-12 h-12 text-muted-foreground mx-auto mb-3" />
                <h3 className="text-base font-semibold text-foreground">Select a participant</h3>
                <p className="text-muted-foreground text-sm mt-1">Choose from the left to manage their communication boards.</p>
              </div>
            </div> :

          <>
              {/* Board tabs — underline style */}
              <div className="bg-background border-b border-border px-6 pt-3">
                <div className="flex items-center gap-2 mb-2">
                  <p className="text-sm font-bold text-foreground">{selectedParticipant?.full_name}</p>
                  <Badge variant="outline" className="text-[10px] gap-1 bg-success/5 border-success/30 text-success font-semibold">
                    <span className="w-1.5 h-1.5 rounded-full bg-success animate-pulse" />
                    Live sync
                  </Badge>
                </div>
                <div className="flex items-end gap-1 overflow-x-auto">
                  {boards.map((b) =>
                <button
                  key={b.id}
                  onClick={() => setSelectedBoard(b.id)}
                  className={`relative px-3 py-2 text-[13px] font-semibold transition-colors duration-150 whitespace-nowrap
                        ${selectedBoard === b.id ?
                  'text-foreground' :
                  'text-muted-foreground hover:text-foreground'}`}>
                  
                      {b.name}
                      {selectedBoard === b.id &&
                  <span className="absolute bottom-[-1px] left-2 right-2 h-0.5 bg-primary rounded-full" />
                  }
                    </button>
                )}
                  {showNewBoard ?
                <div className="flex items-center gap-1 ml-2 mb-1">
                      <Input
                    value={newBoardName}
                    onChange={(e) => setNewBoardName(e.target.value)}
                    placeholder="Board name"
                    className="h-8 w-36 text-xs"
                    autoFocus
                    onKeyDown={(e) => {if (e.key === 'Enter') createBoard();if (e.key === 'Escape') setShowNewBoard(false);}} />
                  
                      <Button size="sm" onClick={createBoard} className="h-8 px-3 text-xs">Save</Button>
                      <Button size="sm" variant="ghost" onClick={() => setShowNewBoard(false)} className="h-8 px-2"><X className="w-3 h-3" /></Button>
                    </div> :

                <Button size="sm" variant="ghost" onClick={() => setShowNewBoard(true)} className="ml-1 mb-1 gap-1 h-8 text-xs text-muted-foreground hover:text-primary">
                      <Plus className="w-3 h-3" /> New Board
                    </Button>
                }
                </div>
              </div>

              {/* Cells grid */}
              <div className="flex-1 overflow-y-auto p-6">
                <div className="flex items-center justify-between mb-4">
                  <div>
                    <h2 className="font-bold text-foreground text-base">{selectedBoardObj?.name || 'Board'}</h2>
                    <p className="text-xs text-muted-foreground mt-0.5">
                      <span className="font-mono">{cells.length}</span> symbols · Changes sync instantly to participant device
                    </p>
                  </div>
                  <Button size="sm" onClick={() => setEditingCell({ label: '', emoji: '◆', background_color: '', tts_text: '' })} className="gap-1.5 h-9">
                    <Plus className="w-3.5 h-3.5" /> Add Symbol
                  </Button>
                </div>

                {loading ?
              <div className="grid grid-cols-4 sm:grid-cols-6 lg:grid-cols-8 gap-2.5">
                    {[...Array(12)].map((_, i) => <div key={i} className="aspect-square rounded-md bg-muted animate-pulse" />)}
                  </div> :
              cells.length === 0 ?
              <div className="card-cl py-16 text-center">
                    <LayoutGrid className="w-10 h-10 text-muted-foreground mx-auto mb-3" />
                    <p className="font-semibold text-foreground text-sm">No symbols yet</p>
                    <p className="text-xs text-muted-foreground mt-1 mb-4">Add symbols to this communication board.</p>
                    <Button className="gap-2" size="sm" onClick={() => setEditingCell({ label: '', emoji: '◆', background_color: '', tts_text: '' })}>
                      <Plus className="w-3.5 h-3.5" /> Add First Symbol
                    </Button>
                  </div> :

              <div className="grid grid-cols-4 sm:grid-cols-6 lg:grid-cols-8 gap-2.5">
                    {cells.map((cell) =>
                <CellTile key={cell.id} cell={cell} onEdit={setEditingCell} onDelete={deleteCell} />
                )}
                  </div>
              }
              </div>
            </>
          }
        </div>
      </div>

      {/* Edit cell modal — iOS sheet */}
      {editingCell &&
      <div className="modal-overlay" onClick={() => setEditingCell(null)}>
          <div className="modal-panel max-w-sm" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between mb-4">
              <h3 className="ios-title-1 text-foreground">{editingCell.id ? 'Edit Symbol' : 'New Symbol'}</h3>
              <button onClick={() => setEditingCell(null)} className="ios-press p-1.5 rounded-lg hover:bg-accent"><X className="w-4 h-4 text-muted-foreground" /></button>
            </div>

            {/* Live preview */}
            <div className="mb-4 flex items-center justify-center p-4 bg-card-elevated rounded-2xl border border-border">
              <div
              className="w-24 rounded-2xl border border-border/50 p-2.5 shadow-[0_2px_8px_rgba(0,0,0,0.08)]"
              style={{ background: editingCell.background_color || 'hsl(var(--card))' }}>
              
                <div
                className="w-full aspect-square rounded-xl mb-1.5 flex items-center justify-center text-3xl"
                style={{ background: editingCell.background_color ? 'rgba(255,255,255,0.15)' : 'hsl(var(--card-elevated))' }}>
                
                  {editingCell.emoji || '◆'}
                </div>
                <p className="text-[10px] font-semibold text-center text-foreground truncate">{editingCell.label || 'Symbol'}</p>
              </div>
            </div>

            <div className="space-y-3.5">
              <div>
                <label className="text-[11px] font-semibold text-foreground mb-1.5 block">Label</label>
                <Input value={editingCell.label} onChange={(e) => setEditingCell((c) => ({ ...c, label: e.target.value }))} placeholder="e.g. I want water" className="h-9 rounded-xl" />
              </div>
              <div>
                <label className="text-[11px] font-semibold text-foreground mb-1.5 block">Emoji / Symbol</label>
                <Input value={editingCell.emoji} onChange={(e) => setEditingCell((c) => ({ ...c, emoji: e.target.value }))} placeholder="◆" className="h-9 rounded-xl text-center text-lg" />
              </div>
              <div>
                <label className="text-[11px] font-semibold text-foreground mb-1.5 block">TTS Text (spoken aloud)</label>
                <Input value={editingCell.tts_text} onChange={(e) => setEditingCell((c) => ({ ...c, tts_text: e.target.value }))} placeholder="I would like some water please" className="h-9 rounded-xl" />
              </div>
              <div>
                <label className="text-[11px] font-semibold text-foreground mb-1.5 block">Background Colour</label>
                <div className="flex items-center gap-3 p-2.5 bg-card-elevated rounded-xl border border-border">
                  <input
                  type="color"
                  value={editingCell.background_color || '#1f2937'}
                  onChange={(e) => setEditingCell((c) => ({ ...c, background_color: e.target.value }))}
                  className="w-9 h-9 rounded-lg border border-border cursor-pointer" />
                
                  <span className="text-xs text-muted-foreground font-mono flex-1">{editingCell.background_color || 'No color'}</span>
                  {editingCell.background_color &&
                <button
                  type="button"
                  onClick={() => setEditingCell((c) => ({ ...c, background_color: '' }))}
                  className="text-[11px] text-primary font-semibold ios-press px-2 py-1 rounded-lg hover:bg-primary/10">
                  
                      Clear
                    </button>
                }
                </div>
              </div>
            </div>
            <div className="flex justify-end gap-2 mt-5">
              <Button variant="outline" onClick={() => setEditingCell(null)} size="sm" className="h-9">Cancel</Button>
              <Button onClick={saveCell} size="sm" className="gap-1.5 h-9">
                <Save className="w-3.5 h-3.5" /> Save Symbol
              </Button>
            </div>
          </div>
        </div>
      }
    </Layout>);

}