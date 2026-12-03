import { useEffect, useState } from 'react';
import { useLegalProfile } from '@/hooks/useMusicianDocuments';
import { useProfile } from '@/hooks/useProfile';
import { emptyLegalProfile } from '@/lib/musicianDocuments';
import LegalProfileFields from './LegalProfileFields';
import { Button } from './ui/button';
import { Save, FileText, MapPin, Landmark } from 'lucide-react';
import { toast } from 'sonner';

export default function LegalProfileEditor({ section }: { section?: 'legal' | 'bank' }) {
  const { profile: basic } = useProfile(); const { profile, isLoading, error, save } = useLegalProfile();
  const [value, setValue] = useState(emptyLegalProfile);
  useEffect(() => { if (profile) setValue({ ...profile, full_name: profile.full_name || basic?.name || '', email: profile.email || basic?.email || '', phone: profile.phone || basic?.telefone || '', city: profile.city || basic?.cidade || '', state: profile.state || basic?.estado || '' }); }, [profile, basic]);
  const saveButton = <Button variant={section ? 'gold' : 'default'} className={section ? 'settings-save gap-2' : undefined} disabled={isLoading || save.isPending || !!error} onClick={async () => { try { await save.mutateAsync(value); toast.success('Perfil jurídico salvo com sucesso'); } catch (e) { toast.error(e instanceof Error ? e.message : 'Não foi possível salvar o perfil jurídico'); } }}><Save />{save.isPending ? 'Salvando…' : section ? 'Salvar Alterações' : 'Salvar perfil jurídico'}</Button>;
  const errorMessage = error && <p role="alert" className="text-destructive">Não foi possível carregar os dados jurídicos. {error.message}</p>;
  if (section) return <div className="space-y-4">
    {errorMessage}
    <div className="settings-actions">{saveButton}</div>
    {section === 'bank' ? <section className="settings-card">
      <h2 className="settings-card-heading"><Landmark className="h-5 w-5 text-gold" />Dados Bancários</h2>
      <LegalProfileFields value={value} onChange={setValue} fields={['pix_key', 'bank_details']} />
    </section> : <>
      <section className="settings-card">
        <h2 className="settings-card-heading"><FileText className="h-5 w-5 text-gold" />Perfil jurídico · Contratado</h2>
        <LegalProfileFields value={value} onChange={setValue} fields={['full_name', 'nationality', 'marital_status', 'profession', 'rg', 'rg_issuer', 'tax_id', 'phone', 'email']} />
      </section>
      <section className="settings-card">
        <h2 className="settings-card-heading"><MapPin className="h-5 w-5 text-gold" />Endereço</h2>
        <LegalProfileFields value={value} onChange={setValue} fields={['street', 'number', 'complement', 'neighborhood', 'city', 'state', 'zip_code']} />
      </section>
    </>}
  </div>;
  return <section className="space-y-4 border-t border-border pt-6">
    <h2 className="text-xl font-semibold">Perfil jurídico · Contratado</h2>
    {errorMessage}
    <LegalProfileFields value={value} onChange={setValue} />
    {saveButton}
  </section>;
}
