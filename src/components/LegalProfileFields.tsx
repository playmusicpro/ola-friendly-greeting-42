import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { legalFields, type LegalProfile, type LegalField } from '@/lib/musicianDocuments';

export default function LegalProfileFields({ value, onChange, prefix = 'legal', compact = false, fields }: { value: LegalProfile; onChange: (value: LegalProfile) => void; prefix?: string; compact?: boolean; fields?: readonly LegalField[] }) {
  return <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">{legalFields.filter(([key]) => (!fields || fields.includes(key)) && (!compact || !['pix_key', 'bank_details'].includes(key))).map(([key, label]) => <div key={key} className={key === 'full_name' || key === 'bank_details' ? 'sm:col-span-2 space-y-1.5' : 'space-y-1.5'}>
    <Label htmlFor={`${prefix}-${key}`}>{label}</Label>
    {key === 'bank_details' ? <Textarea id={`${prefix}-${key}`} maxLength={1000} value={value[key]} onChange={e => onChange({ ...value, [key]: e.target.value })} /> : <Input id={`${prefix}-${key}`} maxLength={255} type={key === 'email' ? 'email' : 'text'} value={value[key]} onChange={e => onChange({ ...value, [key]: e.target.value })} />}
  </div>)}</div>;
}