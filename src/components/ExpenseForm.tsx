import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { Button } from "@/components/ui/button";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { GeneralExpense } from "@/types";
import { useState } from "react";
import { Plus } from "lucide-react";
import { toast } from "sonner";
import { useExpenseCategories } from "@/hooks/useExpenseCategories";
import { autoCategoryColor, builtinExpenseOptions, customCategoryPalette, validateCategoryName } from "@/lib/expenseCategories";

const expenseSchema = z.object({
  descricao: z.string().min(3, "Descrição deve ter ao menos 3 caracteres"),
  categoria: z.string().min(1, "Categoria é obrigatória"),
  valor: z.coerce.number().positive("Valor deve ser positivo"),
  data: z.string().min(1, "Data é obrigatória"),
});

type ExpenseFormData = z.infer<typeof expenseSchema>;

interface ExpenseFormProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSubmit: (data: Omit<GeneralExpense, "id" | "criadoEm">) => void;
  initialData?: GeneralExpense;
}

export function ExpenseForm({ open, onOpenChange, onSubmit, initialData }: ExpenseFormProps) {
  const { categories, createCategory, creating } = useExpenseCategories();
  const [adding, setAdding] = useState(false);
  const [newName, setNewName] = useState("");
  const [newColor, setNewColor] = useState<string | null>(null);
  const [newError, setNewError] = useState<string | null>(null);
  const suggestedColor = newColor ?? autoCategoryColor(categories.map(c => c.color));
  const form = useForm<ExpenseFormData>({
    resolver: zodResolver(expenseSchema),
    defaultValues: initialData
      ? {
          descricao: initialData.descricao,
          categoria: initialData.categoria,
          valor: initialData.valor,
          data: initialData.data,
        }
      : {
          descricao: "",
          categoria: "",
          valor: 0,
          data: new Date().toISOString().split("T")[0],
        },
  });

  const handleSubmit = (data: ExpenseFormData) => {
    onSubmit({
      descricao: data.descricao,
      categoria: data.categoria,
      valor: data.valor,
      data: data.data,
    });
    form.reset();
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{initialData ? "Editar Gasto" : "Novo Gasto"}</DialogTitle>
        </DialogHeader>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(handleSubmit)} className="space-y-4">
            <FormField
              control={form.control}
              name="descricao"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Descrição</FormLabel>
                  <FormControl>
                    <Input placeholder="Ex: Gasolina para show" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <div className="grid grid-cols-2 gap-4">
              <FormField
                control={form.control}
                name="valor"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Valor (R$)</FormLabel>
                    <FormControl>
                      <Input type="number" step="0.01" placeholder="0,00" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="data"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Data</FormLabel>
                    <FormControl>
                      <Input type="date" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            <FormField
              control={form.control}
              name="categoria"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Categoria</FormLabel>
                  <Select onValueChange={field.onChange} value={field.value}>
                    <FormControl>
                      <SelectTrigger>
                        <SelectValue placeholder="Selecione a categoria" />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      {builtinExpenseOptions.map(o => <SelectItem key={o.value} value={o.value}>{o.label}</SelectItem>)}
                      {categories.map(c => <SelectItem key={c.id} value={c.name}><span className="flex items-center gap-2"><i className="inline-block h-2.5 w-2.5 rounded-full ring-1 ring-foreground/25" style={{ backgroundColor: c.color }} aria-hidden="true" />{c.name}</span></SelectItem>)}
                    </SelectContent>
                  </Select>
                  {!adding ? (
                    <Button type="button" variant="ghost" size="sm" className="h-8 px-2 text-gold" onClick={() => { setAdding(true); setNewError(null); }}>
                      <Plus className="h-4 w-4" /> Nova categoria
                    </Button>
                  ) : (
                    <div className="space-y-3 rounded-xl border border-border/70 bg-card/60 p-3">
                      <Input aria-label="Nome da nova categoria" placeholder="Ex: Divulgação" maxLength={40} value={newName} onChange={e => { setNewName(e.target.value); setNewError(null); }} />
                      <div className="flex flex-wrap gap-2" role="radiogroup" aria-label="Cor da categoria">
                        {customCategoryPalette.map(color => (
                          <button key={color} type="button" role="radio" aria-checked={suggestedColor === color} aria-label={`Cor ${color}`} onClick={() => setNewColor(color)}
                            className={`h-6 w-6 rounded-full ring-offset-2 ring-offset-background transition ${suggestedColor === color ? "ring-2 ring-foreground" : "ring-1 ring-foreground/20"}`}
                            style={{ backgroundColor: color }} />
                        ))}
                      </div>
                      {newError && <p className="text-xs text-destructive">{newError}</p>}
                      <div className="flex gap-2">
                        <Button type="button" variant="outline" size="sm" className="flex-1" onClick={() => { setAdding(false); setNewName(""); setNewColor(null); }}>Cancelar</Button>
                        <Button type="button" size="sm" className="flex-1" disabled={creating} onClick={async () => {
                          const invalid = validateCategoryName(newName, categories);
                          if (invalid) { setNewError(invalid); return; }
                          try {
                            const created = await createCategory({ name: newName, color: suggestedColor });
                            field.onChange(created.name);
                            toast.success("Categoria criada");
                            setAdding(false); setNewName(""); setNewColor(null);
                          } catch (e) { setNewError(e instanceof Error ? e.message : "Não foi possível criar a categoria."); }
                        }}>Criar categoria</Button>
                      </div>
                    </div>
                  )}
                  <FormMessage />
                </FormItem>
              )}
            />

            <div className="flex gap-3 pt-4">
              <Button type="button" variant="outline" onClick={() => onOpenChange(false)} className="flex-1">
                Cancelar
              </Button>
              <Button type="submit" className="flex-1">
                {initialData ? "Atualizar" : "Salvar Gasto"}
              </Button>
            </div>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}
