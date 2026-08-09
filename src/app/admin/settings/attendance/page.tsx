'use client';

import { useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';

export default function AttendanceSettingsPage() {
  const [deviceToken, setDeviceToken] = useState<string | null>(null);

  const handleAddDevice = (e: React.FormEvent) => {
    e.preventDefault();
    // Simulate generating a token for a new device
    setDeviceToken(crypto.randomUUID());
  };

  return (
    <div className="flex-1 space-y-4 p-8 pt-6">
      <div className="flex items-center justify-between space-y-2">
        <div>
          <h2 className="text-3xl font-bold tracking-tight">Attendance Settings</h2>
          <p className="text-muted-foreground">
            Configure how your organization captures attendance across hardware and apps.
          </p>
        </div>
      </div>

      <Tabs defaultValue="biometric" className="w-full">
        <TabsList className="grid w-full grid-cols-4 max-w-2xl">
          <TabsTrigger value="general">General</TabsTrigger>
          <TabsTrigger value="biometric">Biometric Devices</TabsTrigger>
          <TabsTrigger value="kiosks">Office Kiosks</TabsTrigger>
          <TabsTrigger value="locations">Geofence Locations</TabsTrigger>
        </TabsList>

        <TabsContent value="general" className="mt-6">
          <Card>
            <CardHeader>
              <CardTitle>Global Settings</CardTitle>
              <CardDescription>Enable or disable attendance capture methods.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-center gap-2">
                <input type="checkbox" id="app" defaultChecked />
                <Label htmlFor="app">Mobile App (Geofenced)</Label>
              </div>
              <div className="flex items-center gap-2">
                <input type="checkbox" id="kiosk" defaultChecked />
                <Label htmlFor="kiosk">Office Kiosks</Label>
              </div>
              <div className="flex items-center gap-2">
                <input type="checkbox" id="biometric" defaultChecked />
                <Label htmlFor="biometric">Biometric Hardware</Label>
              </div>
              <Button>Save Settings</Button>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="biometric" className="mt-6">
          <Card>
            <CardHeader>
              <CardTitle>Registered Biometric Devices</CardTitle>
              <CardDescription>Connect Hikvision, ZKTeco, or other hardware.</CardDescription>
            </CardHeader>
            <CardContent>
              {deviceToken && (
                <div className="mb-4 p-4 bg-green-50 text-green-700 rounded-md">
                  <p className="font-bold">Device added successfully!</p>
                  <p className="text-sm mt-1">Configure your local sync agent with this token:</p>
                  <code className="block mt-2 p-2 bg-green-100 rounded">{deviceToken}</code>
                </div>
              )}
              
              <form onSubmit={handleAddDevice} className="grid gap-4 max-w-sm border p-4 rounded-lg bg-muted/50">
                <h3 className="font-medium">Add New Device</h3>
                <div className="grid gap-2">
                  <Label htmlFor="name">Device Name</Label>
                  <Input id="name" placeholder="e.g. Front Door Hikvision" required />
                </div>
                <div className="grid gap-2">
                  <Label htmlFor="vendor">Vendor</Label>
                  <select id="vendor" className="flex h-9 w-full rounded-md border border-input bg-background px-3 py-1 text-sm shadow-sm transition-colors">
                    <option value="hikvision">Hikvision (ISAPI)</option>
                    <option value="zkteco">ZKTeco (ADMS)</option>
                    <option value="other">Other</option>
                  </select>
                </div>
                <Button type="submit">Generate Sync Token</Button>
              </form>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="kiosks" className="mt-6">
          <Card>
            <CardHeader>
              <CardTitle>Office Kiosks</CardTitle>
              <CardDescription>Manage shared tablets for tap/pin check-in.</CardDescription>
            </CardHeader>
            <CardContent>
              <p className="text-sm text-muted-foreground">Kiosk management coming soon.</p>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="locations" className="mt-6">
          <Card>
            <CardHeader>
              <CardTitle>Geofence Locations</CardTitle>
              <CardDescription>Define office boundaries for the mobile app.</CardDescription>
            </CardHeader>
            <CardContent>
              <p className="text-sm text-muted-foreground">Location management coming soon.</p>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
