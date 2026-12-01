import React, { useMemo, useState } from 'react';
import {
  Ban,
  Brain,
  CheckCircle2,
  Crown,
  Edit3,
  RotateCcw,
  Search,
  Trash2,
  Users,
  X,
  XCircle,
} from 'lucide-react';
import { supabase } from '../../lib/supabaseClient';
import { BrainFoodClaim, UserProfile } from '../../types/vip';

interface AdminMembersTabProps {
  members: UserProfile[];
  brainFoodClaims: BrainFoodClaim[];
  onRefresh: () => Promise<void>;
  onShowToast: (msg: string, type?: 'success' | 'error' | 'info') => void;
}

export const AdminMembersTab: React.FC<AdminMembersTabProps> = ({
  members,
  brainFoodClaims,
  onRefresh,
  onShowToast,
}) => {
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'active' | 'pending' | 'free' | 'suspended'>('all');

  // Edit Member Modal
  const [editingMember, setEditingMember] = useState<UserProfile | null>(null);
  const [editName, setEditName] = useState('');
  const [editCampus, setEditCampus] = useState('');
  const [editLobby, setEditLobby] = useState('');
  const [editRole, setEditRole] = useState<'member' | 'admin'>('member');
  const [editPlan, setEditPlan] = useState('Paket 50K');
  const [editExpiresAt, setEditExpiresAt] = useState('');

  // Suspend Modal
  const [suspendTarget, setSuspendTarget] = useState<UserProfile | null>(null);
  const [suspendReason, setSuspendReason] = useState(
    'Pelanggaran ketentuan penggunaan akun VIP / penyalahgunaan promo.'
  );

  const filteredMembers = useMemo(() => {
    return members.filter((m) => {
      if (statusFilter === 'suspended' && !m.is_suspended) return false;
      if (statusFilter !== 'all' && statusFilter !== 'suspended') {
        if (m.is_suspended || m.membership_status !== statusFilter) return false;
      }
      if (!search.trim()) return true;
      const q = search.toLowerCase();
      return (
        (m.full_name || '').toLowerCase().includes(q) ||
        (m.email || '').toLowerCase().includes(q) ||
        (m.phone_number || '').toLowerCase().includes(q) ||
        (m.member_code || '').toLowerCase().includes(q)
      );
    });
  }, [members, statusFilter, search]);

  const openEditModal = (m: UserProfile) => {
    setEditingMember(m);
    setEditName(m.full_name || '');
    setEditCampus(m.campus_name || 'UNAIR Kampus B');
    setEditLobby(m.faculty_lobby || 'Lobi FISIP');
    setEditRole(m.role || 'member');
    setEditPlan(m.vip_plan_label || 'Paket 50K');
    setEditExpiresAt(m.vip_expires_at ? m.vip_expires_at.split('T')[0] : '');
  };

  const handleSaveEditMember = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingMember) return;
    await supabase
      .from('profiles')
      .update({
        full_name: editName.trim(),
        campus_name: editCampus.trim(),
        faculty_lobby: editLobby.trim(),
        role: editRole,
        vip_plan_label: editPlan.trim(),
        vip_expires_at: editExpiresAt ? new Date(editExpiresAt).toISOString() : null,
      })
      .eq('id', editingMember.id);
    setEditingMember(null);
    onShowToast(`Data member ${editName} berhasil diperbarui!`, 'success');
    await onRefresh();
  };

  const handleMemberAction = async (
    member: UserProfile,
    action: 'activate_vip' | 'revoke_vip' | 'unsuspend'
  ) => {
    await supabase.rpc('admin_manage_member', {
      p_user_id: member.id,
      p_action: action,
      p_days: action === 'activate_vip' ? 30 : 0,
    });
    const labelMap = {
      activate_vip: `VIP ${member.full_name} diaktifkan (+30 hari).`,
      revoke_vip: `Status VIP ${member.full_name} dicabut.`,
      unsuspend: `Akun ${member.full_name} dipulihkan.`,
    };
    onShowToast(labelMap[action], 'success');
    await onRefresh();
  };

  const handleConfirmSuspend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!suspendTarget) return;
    await supabase.rpc('admin_manage_member', {
      p_user_id: suspendTarget.id,
      p_action: 'suspend',
      p_days: 0,
      p_reason: suspendReason.trim() || 'Akun ditangguhkan oleh Admin.',
    });
    onShowToast(`Akun ${suspendTarget.full_name} berhasil di-suspend.`, 'info');
    setSuspendTarget(null);
    await onRefresh();
  };

  const handleUpdateClaimStatus = async (claim: BrainFoodClaim, nextStatus: 'delivered') => {
    await supabase.from('brain_food_claims').update({ status: nextStatus }).eq('id', claim.id);
    onShowToast(`Klaim Brain Food ${claim.claim_month} ditandai terkirim.`, 'success');
    await onRefresh();
  };

  const handleDeleteClaim = async (claim: BrainFoodClaim) => {
    if (!window.confirm('Hapus data klaim Brain Food ini?')) return;
    await supabase.from('brain_food_claims').delete().eq('id', claim.id);
    onShowToast('Klaim Brain Food dihapus.', 'info');
    await onRefresh();
  };

  return (
    <div className="space-y-6">
      {/* Member Management */}
      <div className="bg-white p-6 rounded-xl border-2 border-[#1b1b1e] shadow-[3px_3px_0px_#1b1b1e] space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-wider text-[#00652c]">
              MODUL 5 • MANAJEMEN MEMBER &amp; HAK AKSES VIP
            </p>
            <h2 className="font-display text-xl font-bold text-[#1b1b1e] flex items-center gap-2">
              <Users className="w-5 h-5 text-[#00652c]" />
              Daftar Seluruh User ({members.length})
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Cari nama / email / WA / kode..."
                className="pl-8 pr-3 py-1.5 rounded-lg border-2 border-[#1b1b1e] text-xs bg-[#fbf8fc]"
              />
            </div>

            {(
              [
                { id: 'all', label: 'Semua' },
                { id: 'active', label: 'VIP Aktif' },
                { id: 'pending', label: 'Pending' },
                { id: 'free', label: 'Free' },
                { id: 'suspended', label: 'Suspended' },
              ] as const
            ).map((f) => (
              <button
                key={f.id}
                type="button"
                onClick={() => setStatusFilter(f.id)}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold border-2 border-[#1b1b1e] cursor-pointer ${
                  statusFilter === f.id
                    ? 'bg-[#00652c] text-white'
                    : 'bg-[#f6f2f7] text-[#1b1b1e]'
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b-2 border-[#1b1b1e] text-slate-500 uppercase">
                <th className="py-2.5 px-3">Member</th>
                <th className="py-2.5 px-3">Kampus &amp; Lobi</th>
                <th className="py-2.5 px-3">Status</th>
                <th className="py-2.5 px-3">Masa Berlaku</th>
                <th className="py-2.5 px-3 text-right">Aksi Admin</th>
              </tr>
            </thead>
            <tbody>
              {filteredMembers.map((m) => (
                <tr key={m.id} className="border-b border-slate-200 hover:bg-[#fbf8fc]">
                  <td className="py-3 px-3">
                    <p className="font-bold text-[#1b1b1e]">
                      {m.full_name}{' '}
                      {m.role === 'admin' && (
                        <span className="ml-1 px-1.5 py-0.5 rounded bg-amber-100 text-amber-900 text-[10px] border border-[#1b1b1e]">
                          ADMIN
                        </span>
                      )}
                    </p>
                    <p className="text-[11px] text-slate-500">
                      {m.email} • {m.phone_number || '-'}
                    </p>
                  </td>
                  <td className="py-3 px-3">
                    <p className="font-semibold">{m.campus_name || 'UNAIR Kampus B'}</p>
                    <p className="text-[11px] text-slate-500">{m.faculty_lobby || '-'}</p>
                  </td>
                  <td className="py-3 px-3">
                    {m.is_suspended ? (
                      <span className="px-2 py-0.5 rounded bg-[#ffdad6] text-[#93000a] font-bold border border-[#ba1a1a]">
                        SUSPENDED
                      </span>
                    ) : (
                      <span
                        className={`px-2 py-0.5 rounded font-bold border border-[#1b1b1e] uppercase ${
                          m.membership_status === 'active'
                            ? 'bg-[#6cf8bb] text-[#004d20]'
                            : m.membership_status === 'pending'
                            ? 'bg-amber-100 text-amber-900'
                            : 'bg-slate-100 text-slate-700'
                        }`}
                      >
                        {m.membership_status}
                      </span>
                    )}
                  </td>
                  <td className="py-3 px-3 text-slate-600">
                    {m.vip_expires_at
                      ? new Date(m.vip_expires_at).toLocaleDateString('id-ID')
                      : '-'}
                  </td>
                  <td className="py-3 px-3">
                    <div className="flex flex-wrap justify-end gap-1.5">
                      <button
                        type="button"
                        onClick={() => openEditModal(m)}
                        className="px-2 py-1 rounded bg-white border border-[#1b1b1e] font-bold inline-flex items-center gap-1 cursor-pointer"
                      >
                        <Edit3 className="w-3 h-3" /> Edit
                      </button>

                      {m.membership_status !== 'active' && !m.is_suspended && (
                        <button
                          type="button"
                          onClick={() => handleMemberAction(m, 'activate_vip')}
                          className="px-2 py-1 rounded bg-[#15803d] text-white border border-[#1b1b1e] font-bold inline-flex items-center gap-1 cursor-pointer"
                        >
                          <Crown className="w-3 h-3" /> +30 Hari
                        </button>
                      )}

                      {m.membership_status === 'active' && (
                        <button
                          type="button"
                          onClick={() => handleMemberAction(m, 'revoke_vip')}
                          className="px-2 py-1 rounded bg-amber-100 text-amber-900 border border-[#1b1b1e] font-bold inline-flex items-center gap-1 cursor-pointer"
                        >
                          <XCircle className="w-3 h-3" /> Cabut VIP
                        </button>
                      )}

                      {m.is_suspended ? (
                        <button
                          type="button"
                          onClick={() => handleMemberAction(m, 'unsuspend')}
                          className="px-2 py-1 rounded bg-[#6cf8bb] text-[#004d20] border border-[#1b1b1e] font-bold inline-flex items-center gap-1 cursor-pointer"
                        >
                          <RotateCcw className="w-3 h-3" /> Pulihkan
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setSuspendTarget(m)}
                          className="px-2 py-1 rounded bg-[#ffdad6] text-[#93000a] border border-[#ba1a1a] font-bold inline-flex items-center gap-1 cursor-pointer"
                        >
                          <Ban className="w-3 h-3" /> Suspend
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Brain Food Claims */}
      <div className="bg-white p-6 rounded-xl border-2 border-[#1b1b1e] shadow-[3px_3px_0px_#1b1b1e] space-y-4">
        <div className="flex items-center gap-2">
          <Brain className="w-5 h-5 text-[#00652c]" />
          <h3 className="font-display text-lg font-bold text-[#1b1b1e]">
            Daftar Klaim Brain Food Bulanan ({brainFoodClaims.length})
          </h3>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b-2 border-[#1b1b1e] text-slate-500 uppercase">
                <th className="py-2 px-3">Bulan</th>
                <th className="py-2 px-3">Varian Dipilih</th>
                <th className="py-2 px-3">Titik Drop-off</th>
                <th className="py-2 px-3">Status</th>
                <th className="py-2 px-3 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody>
              {brainFoodClaims.length === 0 ? (
                <tr>
                  <td colSpan={5} className="py-6 text-center text-slate-500">
                    Belum ada klaim Brain Food masuk.
                  </td>
                </tr>
              ) : (
                brainFoodClaims.map((c) => (
                  <tr key={c.id} className="border-b border-slate-200">
                    <td className="py-2.5 px-3 font-bold">{c.claim_month}</td>
                    <td className="py-2.5 px-3 font-semibold">{c.variant_name || c.item_name}</td>
                    <td className="py-2.5 px-3">{c.dropoff_label || 'Lobi Kampus'}</td>
                    <td className="py-2.5 px-3">
                      <span className="px-2 py-0.5 rounded bg-[#6cf8bb] text-[#004d20] font-bold border border-[#1b1b1e]">
                        {c.status}
                      </span>
                    </td>
                    <td className="py-2.5 px-3 text-right space-x-2">
                      {c.status !== 'delivered' && (
                        <button
                          type="button"
                          onClick={() => handleUpdateClaimStatus(c, 'delivered')}
                          className="px-2.5 py-1 rounded bg-[#15803d] text-white font-bold border border-[#1b1b1e] inline-flex items-center gap-1 cursor-pointer"
                        >
                          <CheckCircle2 className="w-3 h-3" /> Tandai Terkirim
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => handleDeleteClaim(c)}
                        className="px-2.5 py-1 rounded bg-[#ffdad6] text-[#93000a] font-bold border border-[#ba1a1a] inline-flex items-center gap-1 cursor-pointer"
                      >
                        <Trash2 className="w-3 h-3" /> Hapus
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Modal: Edit Member */}
      {editingMember && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <form
            onSubmit={handleSaveEditMember}
            className="bg-white w-full max-w-md rounded-xl border-2 border-[#1b1b1e] shadow-2xl p-6 space-y-3"
          >
            <div className="flex items-center justify-between">
              <h3 className="font-display font-bold text-lg">Edit Data Member</h3>
              <button
                type="button"
                onClick={() => setEditingMember(null)}
                className="p-1 rounded border border-[#1b1b1e]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div>
              <label className="block text-xs font-bold mb-1">Nama Lengkap</label>
              <input
                type="text"
                required
                value={editName}
                onChange={(e) => setEditName(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border-2 border-[#1b1b1e] text-xs"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold mb-1">Kampus</label>
                <input
                  type="text"
                  value={editCampus}
                  onChange={(e) => setEditCampus(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border-2 border-[#1b1b1e] text-xs"
                />
              </div>
              <div>
                <label className="block text-xs font-bold mb-1">Lobi Drop-off</label>
                <input
                  type="text"
                  value={editLobby}
                  onChange={(e) => setEditLobby(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border-2 border-[#1b1b1e] text-xs"
                />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold mb-1">Role</label>
                <select
                  value={editRole}
                  onChange={(e) => setEditRole(e.target.value as 'member' | 'admin')}
                  className="w-full px-3 py-2 rounded-lg border-2 border-[#1b1b1e] text-xs bg-white"
                >
                  <option value="member">member</option>
                  <option value="admin">admin</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-bold mb-1">Paket VIP</label>
                <input
                  type="text"
                  value={editPlan}
                  onChange={(e) => setEditPlan(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border-2 border-[#1b1b1e] text-xs"
                />
              </div>
            </div>
            <div>
              <label className="block text-xs font-bold mb-1">VIP Expires At</label>
              <input
                type="date"
                value={editExpiresAt}
                onChange={(e) => setEditExpiresAt(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border-2 border-[#1b1b1e] text-xs"
              />
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setEditingMember(null)}
                className="px-4 py-2 rounded-lg bg-slate-100 border border-[#1b1b1e] text-xs font-bold"
              >
                Batal
              </button>
              <button
                type="submit"
                className="px-4 py-2 rounded-lg bg-[#00652c] text-white border-2 border-[#1b1b1e] text-xs font-bold"
              >
                Simpan Perubahan
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Modal: Suspend User */}
      {suspendTarget && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <form
            onSubmit={handleConfirmSuspend}
            className="bg-white w-full max-w-md rounded-xl border-2 border-[#1b1b1e] shadow-2xl p-6 space-y-4"
          >
            <h3 className="font-display font-bold text-lg text-[#ba1a1a]">
              Keluarkan / Suspend {suspendTarget.full_name}
            </h3>
            <div>
              <label className="block text-xs font-bold mb-1">Alasan Penangguhan</label>
              <textarea
                rows={3}
                required
                value={suspendReason}
                onChange={(e) => setSuspendReason(e.target.value)}
                className="w-full p-3 rounded-lg border-2 border-[#1b1b1e] text-xs"
              />
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setSuspendTarget(null)}
                className="px-4 py-2 rounded-lg bg-slate-100 border border-[#1b1b1e] text-xs font-bold"
              >
                Batal
              </button>
              <button
                type="submit"
                className="px-4 py-2 rounded-lg bg-[#ba1a1a] text-white border-2 border-[#1b1b1e] text-xs font-bold"
              >
                Suspend Akun
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
