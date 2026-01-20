'use client';

import { useState } from 'react';
import { Device, MaintenanceRecord, Vehicle } from '@/types';
import { GlassCard } from '@/components/ui/GlassCard';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Textarea } from '@/components/ui/textarea';
import { Activity, CheckCircle, Wrench, Calendar, FileText } from 'lucide-react';

interface EquipmentMaintenanceClientProps {
    initialDevice: Device;
    vehicle: Vehicle;
}

export function EquipmentMaintenanceClient({ initialDevice, vehicle }: EquipmentMaintenanceClientProps) {
    const [device, setDevice] = useState<Device>(initialDevice);
    const [isDialogOpen, setIsDialogOpen] = useState(false);
    const [isSubmitting, setIsSubmitting] = useState(false);

    // Form State
    const [technician, setTechnician] = useState(device.assignedContacts[0]?.name || '');
    const [cost, setCost] = useState('');
    const [notes, setNotes] = useState('');

    const now = new Date();
    const isOverdue = device.nextMaintenanceDate ? new Date(device.nextMaintenanceDate) < now : false;
    const daysUntilDue = device.nextMaintenanceDate
        ? Math.ceil((new Date(device.nextMaintenanceDate).getTime() - now.getTime()) / (1000 * 60 * 60 * 24))
        : 0;

    // Estimate maintenance cost based on criticality (just for display)
    const estimatedCost = device.criticality === 'critical' ? 1500 :
        device.criticality === 'high' ? 1000 :
            device.criticality === 'medium' ? 600 : 300;

    const handleSubmit = async () => {
        setIsSubmitting(true);

        // Construct record
        const record: Omit<MaintenanceRecord, 'id'> = {
            deviceId: device.id,
            vehicleId: vehicle.id,
            date: new Date(),
            type: 'preventive',
            description: `Maintenance completed for ${device.name}`,
            technician,
            cost: cost ? parseFloat(cost) : undefined,
            notes: notes || undefined,
            nextDueDate: new Date(Date.now() + device.maintenanceIntervalDays * 24 * 60 * 60 * 1000)
        };

        // Calculate optimistic next due date
        const nextDueDate = record.nextDueDate;

        // Call API
        try {
            const response = await fetch('/api/maintenance/log', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    vehicleId: vehicle.id,
                    deviceId: device.id,
                    record
                }),
            });

            if (response.ok) {
                // Update local state
                setDevice(prev => ({
                    ...prev,
                    lastMaintenanceDate: record.date,
                    nextMaintenanceDate: nextDueDate || new Date(),
                    status: 'upcoming' // Reset status
                }));

                setIsDialogOpen(false);
                setCost('');
                setNotes('');
            } else {
                console.error('Failed to save log');
            }
        } catch (err) {
            console.error(err);
        } finally {
            setIsSubmitting(false);
        }
    };

    return (
        <div className="space-y-8">
            <GlassCard className="bg-gradient-to-br from-white/10 to-transparent border-white/10">
                <h3 className="text-lg font-bold text-white mb-6 flex items-center gap-2">
                    <Activity className="h-5 w-5 text-emerald-400" />
                    Maintenance Status
                </h3>

                <div className="space-y-6">
                    <div className="relative pl-4 border-l-2 border-white/10 space-y-1">
                        <span className="text-xs text-slate-400 uppercase tracking-wider">Last Service</span>
                        <div className="text-xl font-bold text-white">
                            {device.lastMaintenanceDate ? new Date(device.lastMaintenanceDate).toLocaleDateString() : 'Never'}
                        </div>
                        <div className="text-sm text-slate-500">
                            {device.lastMaintenanceDate ?
                                `${Math.floor((new Date().getTime() - new Date(device.lastMaintenanceDate).getTime()) / (1000 * 60 * 60 * 24))} days ago` :
                                'No record'}
                        </div>
                    </div>

                    <div className={`relative pl-4 border-l-2 ${isOverdue ? 'border-red-500' : 'border-blue-500'} space-y-1`}>
                        <span className="text-xs text-slate-400 uppercase tracking-wider">Next Due</span>
                        <div className={`text-xl font-bold ${isOverdue ? 'text-red-400' : 'text-blue-400'}`}>
                            {device.nextMaintenanceDate ? new Date(device.nextMaintenanceDate).toLocaleDateString() : 'N/A'}
                        </div>
                        <div className={`text-sm ${isOverdue ? 'text-red-400 font-medium' : 'text-blue-300'}`}>
                            {isOverdue ? `${Math.abs(daysUntilDue)} days overdue` : `in ${daysUntilDue} days`}
                        </div>
                    </div>

                    <div className="relative pl-4 border-l-2 border-emerald-500 space-y-1">
                        <span className="text-xs text-slate-400 uppercase tracking-wider">Est. Cost</span>
                        <div className="text-xl font-bold text-emerald-400">
                            QAR {estimatedCost.toLocaleString()}
                        </div>
                        <div className="text-sm text-emerald-300">
                            Per cycle
                        </div>
                    </div>
                </div>

                <div className="mt-8 pt-6 border-t border-white/10">
                    <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
                        <DialogTrigger asChild>
                            <button className="w-full py-3 bg-white text-black font-semibold rounded-xl hover:bg-slate-200 transition-colors flex items-center justify-center gap-2">
                                <Wrench className="h-4 w-4" />
                                Log Maintenance
                            </button>
                        </DialogTrigger>
                        <DialogContent className="sm:max-w-[425px] glass-dialog text-white border-white/10">
                            <DialogHeader>
                                <DialogTitle className="text-white">Complete Maintenance</DialogTitle>
                                <DialogDescription className="text-slate-400">
                                    Record maintenance completion for <span className="text-white font-medium">{device.name}</span>
                                </DialogDescription>
                            </DialogHeader>

                            <div className="grid gap-4 py-4">
                                <div className="grid grid-cols-4 items-center gap-4">
                                    <label htmlFor="technician" className="text-right text-sm font-medium text-slate-200">
                                        Technician
                                    </label>
                                    <input
                                        id="technician"
                                        value={technician}
                                        onChange={(e) => setTechnician(e.target.value)}
                                        className="col-span-3 flex h-10 w-full rounded-md border border-white/20 bg-white/10 px-3 py-2 text-sm text-white placeholder:text-slate-500 focus-visible:outline-none focus:border-blue-500 transition-colors"
                                        placeholder="Enter technician name"
                                    />
                                </div>
                                <div className="grid grid-cols-4 items-center gap-4">
                                    <label htmlFor="cost" className="text-right text-sm font-medium text-slate-200">
                                        Cost (QAR)
                                    </label>
                                    <input
                                        id="cost"
                                        type="number"
                                        value={cost}
                                        onChange={(e) => setCost(e.target.value)}
                                        className="col-span-3 flex h-10 w-full rounded-md border border-white/20 bg-white/10 px-3 py-2 text-sm text-white placeholder:text-slate-500 focus-visible:outline-none focus:border-blue-500 transition-colors"
                                        placeholder="Optional"
                                    />
                                </div>
                                <div className="grid grid-cols-4 items-start gap-4">
                                    <label htmlFor="notes" className="text-right text-sm font-medium text-slate-200 pt-2">
                                        Notes
                                    </label>
                                    <Textarea
                                        id="notes"
                                        value={notes}
                                        onChange={(e) => setNotes(e.target.value)}
                                        className="col-span-3 bg-white/10 border-white/20 text-white placeholder:text-slate-500 focus:border-blue-500"
                                        placeholder="Details about the work performed..."
                                        rows={3}
                                    />
                                </div>
                            </div>

                            <DialogFooter>
                                <Button
                                    type="button"
                                    variant="ghost"
                                    onClick={() => setIsDialogOpen(false)}
                                    disabled={isSubmitting}
                                    className="text-slate-400 hover:text-white hover:bg-white/10"
                                >
                                    Cancel
                                </Button>
                                <Button
                                    type="button"
                                    onClick={handleSubmit}
                                    disabled={isSubmitting || !technician.trim()}
                                    className="bg-blue-600 hover:bg-blue-500 text-white"
                                >
                                    {isSubmitting ? 'Saving...' : 'Confirm'}
                                </Button>
                            </DialogFooter>
                        </DialogContent>
                    </Dialog>
                </div>
            </GlassCard>
        </div>
    );
}
