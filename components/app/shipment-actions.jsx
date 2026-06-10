'use client';

import { useTransition } from 'react';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Button } from '@/components/ui/button';
import { SHIPMENT_STATUSES } from '@/lib/exportops/constants';
import { updateShipmentStatus, deleteShipment } from '@/app/(app)/shipments/actions';
import { toast } from 'sonner';
import { Trash2, Loader2 } from 'lucide-react';

export function ShipmentActions({ id, status }) {
  const [isPending, startTransition] = useTransition();

  const onStatusChange = (next) => {
    startTransition(async () => {
      const res = await updateShipmentStatus(id, next);
      if (res?.error) toast.error(res.error);
      else toast.success(`Status updated to “${next}”`);
    });
  };

  const onDelete = () => {
    if (!confirm('Delete this shipment? This cannot be undone.')) return;
    startTransition(async () => {
      const res = await deleteShipment(id);
      if (res?.error) toast.error(res.error);
    });
  };

  return (
    <div className="flex items-center gap-2">
      <div className="w-56">
        <Select defaultValue={status} onValueChange={onStatusChange}>
          <SelectTrigger className="h-9"><SelectValue /></SelectTrigger>
          <SelectContent>{SHIPMENT_STATUSES.map((s) => <SelectItem key={s} value={s}>{s}</SelectItem>)}</SelectContent>
        </Select>
      </div>
      <Button onClick={onDelete} variant="outline" size="sm" disabled={isPending} className="border-slate-300 text-slate-700">
        {isPending ? <Loader2 className="h-4 w-4 animate-spin"/> : <Trash2 className="h-4 w-4"/>}
      </Button>
    </div>
  );
}
