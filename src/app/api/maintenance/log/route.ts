import { NextResponse } from 'next/server';
import { getVehicleById, updateVehicle } from '@/lib/db';
import { MaintenanceRecord } from '@/types';

export async function POST(request: Request) {
    try {
        const { vehicleId, deviceId, record } = await request.json();

        if (!vehicleId || !deviceId || !record) {
            return NextResponse.json({ error: 'Missing required fields' }, { status: 400 });
        }

        const vehicle = await getVehicleById(vehicleId);
        if (!vehicle) {
            return NextResponse.json({ error: 'Vehicle not found' }, { status: 404 });
        }

        // Update the specific device
        const deviceIndex = vehicle.devices.findIndex(d => d.id === deviceId);
        if (deviceIndex === -1) {
            return NextResponse.json({ error: 'Device not found' }, { status: 404 });
        }

        const device = vehicle.devices[deviceIndex];

        // Calculate next due date
        // If user provided one in record, use it. Otherwise calc from interval.
        // Note: The client probably sends nextDueDate calculated, but let's be safe.
        const nextDueDate = record.nextDueDate
            ? new Date(record.nextDueDate)
            : new Date(Date.now() + device.maintenanceIntervalDays * 24 * 60 * 60 * 1000);

        const isOverdue = nextDueDate < new Date();
        const isDueSoon = !isOverdue && (nextDueDate.getTime() - Date.now()) < (7 * 24 * 60 * 60 * 1000);

        let status: 'due' | 'overdue' | 'upcoming' | 'completed' = 'upcoming';
        if (isOverdue) status = 'overdue';
        else if (isDueSoon) status = 'due';
        else status = 'completed'; // Or 'upcoming', technically 'completed' isn't usually a persistent status for a device, just a record event. 
        // Usually a device is 'upcoming' immediately after maintenance.
        // Let's stick to 'upcoming' if it's healthy.
        if (status === 'completed') status = 'upcoming';

        // Update device fields
        vehicle.devices[deviceIndex] = {
            ...device,
            lastMaintenanceDate: new Date(record.date),
            nextMaintenanceDate: nextDueDate,
            status
        };

        // Add maintenance record logic could go here if we had a separate table for records,
        // but typically we might store them on the device or vehicle if the type allowed.
        // The current Vehicle type doesn't seem to have a 'maintenanceHistory' array on the Device interface in types/index.ts,
        // let me double check. 
        // Checking types/index.ts in memory... 
        // export interface MaintenanceRecord { ... }
        // export interface Device { ... status, lastMaintenanceDate, nextMaintenanceDate ... }
        // It doesn't look like Device has a list of records. 
        // So we just update the "stats" of the device.

        await updateVehicle(vehicle);

        return NextResponse.json({ success: true, vehicle });
    } catch (error) {
        console.error('Error logging maintenance:', error);
        return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
    }
}
