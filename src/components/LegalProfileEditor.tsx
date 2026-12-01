import { useEffect, useState } from 'react';
import { useLegalProfile } from '@/hooks/useMusicianDocuments';
import { useProfile } from '@/hooks/useProfile';
import { emptyLegalProfile } from '@/lib/musicianDocuments';
import LegalProfileFields from './LegalProfileFields';
import { Button } from './ui/button';
import { Save } from 'lucide-react';
import { toast } from 'sonner';

export default function LegalProfileEditor() {
  const { profile: basic } = useProfile(); const { profile, isLoading, error, save } = useLegalProfile();
  const [value, setValue] = useState(emptyLegalProfile);
  useEffect(() => { if (profile) setValue({ ...profile, full_name: profile.full_name || basic?.name || '', email: profile.email || basic?.email || '', phone: profile.phone || basic?.telefone || '', city: profile.city || basic?.cidade || '', state: profile.state || basic?.estado || '' }); }, [profile, basic]);
  return <section className="space-y-4 border-t border-border pt-6">
    <h2 className="text-xl font-semibold">Perfil jurídico · Contratado</h2>
    {error && <p role="alert" className="text-destructive">Não foi possível carregar os dados jurídicos. {error.message}</p>}
    <LegalProfileFields value={value} onChange={setValue} />
    <Button disabled={isLoading || save.isPending || !!error} onClick={async () => { try { await save.mutateAsync(value); toast.success('Perfil jurídico salvo com sucesso'); } catch (e) { toast.error(e instanceof Error ? e.message : 'Não foi possível salvar o perfil jurídico'); } }}><Save />{save.isPending ? 'Salvando…' : 'Salvar perfil jurídico'}</Button>
  </section>;
}