'use client';

import { useState } from 'react';
import { Vehicle, MaintenanceRecord } from '@/types';
import { GlassCard } from '@/components/ui/GlassCard';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { MaintenanceTracker } from '@/components/MaintenanceTracker';
import {
  ArrowLeft,
  Car,
  Ambulance,
  Helicopter,
  MapPin,
  Calendar,
  Users,
  Wrench,
  AlertTriangle,
  Clock,
  Activity
} from 'lucide-react';
import Link from 'next/link';

interface VehicleDetailsClientProps {
  vehicle: Vehicle;
}

export function VehicleDetailsClient({ vehicle }: VehicleDetailsClientProps) {
  const [currentVehicle, setCurrentVehicle] = useState<Vehicle>(vehicle);

  const handleMaintenanceCompleted = async (deviceId: string, record: Omit<MaintenanceRecord, 'id'>) => {
    // 1. Optimistic UI Update
    const nextDueDate = record.nextDueDate || new Date(Date.now() +
      (currentVehicle.devices.find(d => d.id === deviceId)?.maintenanceIntervalDays || 30) * 24 * 60 * 60 * 1000);

    setCurrentVehicle(prevVehicle => {
      return {
        ...prevVehicle,
        devices: prevVehicle.devices.map(device => {
          if (device.id === deviceId) {
            const isOverdue = nextDueDate < new Date();
            const isDueSoon = !isOverdue && (nextDueDate.getTime() - Date.now()) < (7 * 24 * 60 * 60 * 1000);

            let status: 'due' | 'overdue' | 'upcoming' | 'completed' = 'upcoming';
            if (isOverdue) status = 'overdue';
            else if (isDueSoon) status = 'due';
            else status = 'upcoming'; // Reset to upcoming after maintenance

            return {
              ...device,
              lastMaintenanceDate: record.date,
              nextMaintenanceDate: nextDueDate,
              status
            };
          }
          return device;
        })
      };
    });

    // 2. Persist to Backend
    try {
      const response = await fetch('/api/maintenance/log', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          vehicleId: currentVehicle.id,
          deviceId,
          record
        }),
      });

      if (!response.ok) {
        console.error('Failed to save maintenance log');
        // Optionally revert state here if critical
      }
    } catch (error) {
      console.error('Error saving maintenance log:', error);
    }
  };

  // Calculate device statistics
  const deviceStats = currentVehicle.devices.reduce((acc, device) => {
    // Use a map to track unique statuses or just count directly
    const s = device.status === 'completed' ? 'upcoming' : device.status;
    // 'completed' isn't really a persistent state for stats usually, but if it is mapped to upcoming in UI
    acc[s] = (acc[s] || 0) + 1;
    return acc;
  }, {} as Record<string, number>);

  const overdueCount = deviceStats.overdue || 0;
  const dueCount = deviceStats.due || 0;
  const totalDevices = currentVehicle.devices.length;
  const healthPercentage = Math.round(((totalDevices - overdueCount - dueCount) / totalDevices) * 100);

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'overdue': return 'text-red-200 bg-red-500/20 border-red-400/30';
      case 'due': return 'text-amber-200 bg-amber-500/20 border-amber-400/30';
      case 'upcoming': return 'text-cyan-200 bg-cyan-500/20 border-cyan-400/30';
      case 'completed': return 'text-emerald-200 bg-emerald-500/20 border-emerald-400/30';
      default: return 'text-slate-200 bg-slate-500/20 border-slate-400/30';
    }
  };

  const getCriticalityColor = (criticality: string) => {
    switch (criticality) {
      case 'critical': return 'text-red-200 bg-red-500/20 border-red-400/30';
      case 'high': return 'text-amber-200 bg-amber-500/20 border-amber-400/30';
      case 'medium': return 'text-yellow-200 bg-yellow-500/20 border-yellow-400/30';
      case 'low': return 'text-emerald-200 bg-emerald-500/20 border-emerald-400/30';
      default: return 'text-slate-200 bg-slate-500/20 border-slate-400/30';
    }
  };

  const getVehicleIcon = (type: string) => {
    switch (type) {
      case 'car': return <Car className="h-8 w-8" />;
      case 'ambulance': return <Ambulance className="h-8 w-8" />;
      case 'helicopter': return <Helicopter className="h-8 w-8" />;
    }
  };

  return (
    <div className="min-h-screen fade-in">
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Header */}
        <div className="mb-8 flex items-center justify-between">
          <div>
            <Link
              href="/vehicles"
              className="inline-flex items-center gap-2 text-slate-300 hover:text-white transition-colors mb-4"
            >
              <ArrowLeft className="h-5 w-5" />
              Back to Fleet
            </Link>
            <h1 className="text-3xl font-bold text-white">{currentVehicle.name} Details</h1>
            <p className="mt-1 text-sm text-slate-300">
              Equipment maintenance and status overview
            </p>
          </div>
          <Badge className={currentVehicle.status === 'active' ? 'bg-emerald-500/20 text-emerald-200 border-emerald-400/30' :
            currentVehicle.status === 'maintenance' ? 'bg-amber-500/20 text-amber-200 border-amber-400/30' :
              'bg-red-500/20 text-red-200 border-red-400/30'}>
            {currentVehicle.status.replace('_', ' ')}
          </Badge>
        </div>

        {/* Vehicle Header */}
        <div className="glass-card rounded-2xl p-8 mb-8">
          <div className="flex items-start gap-6">
            <div className="p-4 rounded-2xl bg-gradient-to-br from-blue-500/30 via-cyan-400/20 to-emerald-400/20 text-cyan-100 shadow-lg shadow-blue-500/20">
              {getVehicleIcon(currentVehicle.type)}
            </div>
            <div className="flex-1">
              <div className="flex items-center gap-3 mb-2">
                <h2 className="text-2xl font-bold text-white">{currentVehicle.name}</h2>
                <Badge variant="outline">{currentVehicle.type}</Badge>
              </div>
              <p className="text-lg text-slate-300 mb-4">{currentVehicle.model}</p>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <div className="flex items-center gap-2 text-slate-300">
                  <MapPin className="h-5 w-5" />
                  <span>{currentVehicle.location}</span>
                </div>
                <div className="flex items-center gap-2 text-slate-300">
                  <Calendar className="h-5 w-5" />
                  <span>Next Inspection: {currentVehicle.nextInspectionDate.toLocaleDateString()}</span>
                </div>
                <div className="flex items-center gap-2 text-slate-300">
                  <Users className="h-5 w-5" />
                  <span>{currentVehicle.assignedContacts.length} assigned contacts</span>
                </div>
              </div>

              {(currentVehicle.mileage || currentVehicle.flightHours) && (
                <div className="mt-4 text-slate-300">
                  {currentVehicle.mileage && <span>Mileage: {currentVehicle.mileage.toLocaleString()} km</span>}
                  {currentVehicle.flightHours && <span>Flight Hours: {currentVehicle.flightHours.toLocaleString()} hrs</span>}
                </div>
              )}

              {currentVehicle.notes && (
                <div className="mt-4 p-3 rounded-xl bg-white/10 border border-white/10">
                  <p className="text-sm text-slate-200">{currentVehicle.notes}</p>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Statistics Cards */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
          <GlassCard className="p-6">
            <div className="flex flex-row items-center justify-between space-y-0 pb-2 mb-2">
              <h3 className="text-sm font-medium text-slate-200">Maintenance Health</h3>
              <Activity className="h-4 w-4 text-slate-400" />
            </div>
            <div>
              <div className="text-2xl font-bold mb-2 text-white">{healthPercentage}%</div>
              <Progress value={healthPercentage} className="h-2 bg-white/10" />
            </div>
          </GlassCard>

          <GlassCard className="p-6">
            <div className="flex flex-row items-center justify-between space-y-0 pb-2 mb-2">
              <h3 className="text-sm font-medium text-slate-200">Total Devices</h3>
              <Wrench className="h-4 w-4 text-slate-400" />
            </div>
            <div>
              <div className="text-2xl font-bold text-white">{totalDevices}</div>
              <p className="text-xs text-slate-400">Equipment items</p>
            </div>
          </GlassCard>

          <GlassCard className={`p-6 ${overdueCount > 0 ? 'border-red-500/30 bg-red-500/5' : ''}`}>
            <div className="flex flex-row items-center justify-between space-y-0 pb-2 mb-2">
              <h3 className="text-sm font-medium text-slate-200">Overdue Items</h3>
              <AlertTriangle className="h-4 w-4 text-red-500" />
            </div>
            <div>
              <div className="text-2xl font-bold text-red-500">{overdueCount}</div>
              <p className="text-xs text-slate-400">Require immediate attention</p>
            </div>
          </GlassCard>

          <GlassCard className="p-6">
            <div className="flex flex-row items-center justify-between space-y-0 pb-2 mb-2">
              <h3 className="text-sm font-medium text-slate-200">Due Soon</h3>
              <Clock className="h-4 w-4 text-amber-500" />
            </div>
            <div>
              <div className="text-2xl font-bold text-amber-500">{dueCount}</div>
              <p className="text-xs text-slate-400">Within 7 days</p>
            </div>
          </GlassCard>
        </div>

        {/* Device List */}
        <div>
          <h2 className="text-2xl font-bold text-white mb-6">Equipment & Maintenance Status</h2>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {currentVehicle.devices.map((device) => (
              <div key={device.id} className="space-y-4">
                <Link href={`/equipment/${device.id}`}>
                  <GlassCard hoverEffect className="group cursor-pointer">
                    <div className="p-4 sm:p-6 sm:pb-3">
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-1">
                        <h3 className="text-lg font-bold text-white group-hover:text-blue-400 transition-colors">{device.name}</h3>
                        <div className="flex items-center gap-2">
                          <Badge className={`${getCriticalityColor(device.criticality)} border`}>
                            {device.criticality}
                          </Badge>
                          <Badge className={`${getStatusColor(device.status)} border`}>
                            {device.status.replace('_', ' ')}
                          </Badge>
                        </div>
                      </div>
                      <p className="text-sm text-slate-400">{device.type.replace('_', ' ')}</p>
                    </div>

                    <div className="p-4 sm:p-6 pt-0 sm:pt-0 space-y-4">
                      <p className="text-sm text-slate-300">{device.description}</p>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
                        <div>
                          <span className="font-medium text-slate-400 block mb-1">Location</span>
                          <p className="text-white bg-white/5 px-2 py-1 rounded border border-white/10">{device.location}</p>
                        </div>
                        <div>
                          <span className="font-medium text-slate-400 block mb-1">Interval</span>
                          <p className="text-white bg-white/5 px-2 py-1 rounded border border-white/10">{device.maintenanceIntervalDays} days</p>
                        </div>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
                        <div>
                          <span className="font-medium text-slate-400 block mb-1">Last Maintenance</span>
                          <p className="text-slate-200 flex items-center gap-2">
                            <Calendar className="w-3.5 h-3.5 text-slate-500" />
                            {device.lastMaintenanceDate?.toLocaleDateString() || 'Never'}
                          </p>
                        </div>
                        <div>
                          <span className="font-medium text-slate-400 block mb-1">Next Due</span>
                          <p className={`font-medium flex items-center gap-2 ${device.status === 'overdue' ? 'text-red-400' :
                            device.status === 'due' ? 'text-amber-400' : 'text-emerald-400'}`}>
                            <Clock className="w-3.5 h-3.5" />
                            {device.nextMaintenanceDate.toLocaleDateString()}
                          </p>
                        </div>
                      </div>

                      {device.serialNumber && (
                        <div className="text-xs text-slate-500 border-t border-white/5 pt-3 mt-4">
                          <span className="uppercase tracking-wider mr-2">Serial:</span>
                          <span className="text-slate-400 font-mono">{device.serialNumber}</span>
                          {device.manufacturer && <span className="text-slate-600 mx-2">|</span>}
                          {device.manufacturer && <span>{device.manufacturer}</span>}
                        </div>
                      )}

                      <div className="flex items-center gap-2 text-xs text-slate-500 pt-1">
                        <Users className="h-3 w-3" />
                        <span>{device.assignedContacts[0]?.name}</span>
                      </div>
                    </div>
                  </GlassCard>
                </Link>

                {/* Maintenance Tracker */}
                <GlassCard className="p-3 sm:p-4 bg-black/20">
                  <MaintenanceTracker
                    device={device}
                    onMaintenanceCompleted={handleMaintenanceCompleted}
                  />
                </GlassCard>
              </div>
            ))}
          </div>
        </div>

        {/* Assigned Contacts */}
        <div className="mt-8">
          <h2 className="text-2xl font-bold text-white mb-6">Assigned Contacts</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {currentVehicle.assignedContacts.map((contact) => (
              <GlassCard key={contact.id} className="p-4 hover:border-blue-500/30 transition-colors cursor-default">
                <div className="flex items-center gap-4">
                  <div className="w-12 h-12 rounded-full flex items-center justify-center text-cyan-100 font-semibold text-lg bg-gradient-to-br from-blue-600 via-cyan-500 to-emerald-500 shadow-lg shadow-blue-500/20">
                    {contact.name.charAt(0)}
                  </div>
                  <div>
                    <p className="font-bold text-white">{contact.name}</p>
                    <p className="text-xs text-blue-400 uppercase tracking-wide font-medium">{contact.role}</p>
                    <div className="flex flex-col gap-1 mt-2">
                      {contact.email && (
                        <p className="text-xs text-slate-400 flex items-center gap-1.5 hover:text-white transition-colors">
                          <span className="w-1 h-1 rounded-full bg-slate-600"></span>
                          {contact.email}
                        </p>
                      )}
                      {contact.phone && (
                        <p className="text-xs text-slate-400 flex items-center gap-1.5 hover:text-white transition-colors">
                          <span className="w-1 h-1 rounded-full bg-slate-600"></span>
                          {contact.phone}
                        </p>
                      )}
                    </div>
                  </div>
                </div>
              </GlassCard>
            ))}
          </div>
        </div>
      </main>
    </div>
  );
}
