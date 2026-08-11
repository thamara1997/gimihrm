'use client';

import { useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Badge } from '@/components/ui/badge';
import {
  Fingerprint,
  Tablet,
  MapPin,
  Clock,
  Settings,
  Plus,
  Trash2,
  RefreshCw,
  Copy,
  CheckCircle2,
  XCircle,
  AlertTriangle,
  Radio,
  Navigation,
} from 'lucide-react';
import {
  createBiometricDevice,
  testDeviceConnection,
  toggleDeviceActive,
  deleteBiometricDevice,
} from '@/actions/biometric';
import {
  saveGeneralSettings,
  addOfficeLocation,
  deleteOfficeLocation,
  createKiosk,
  toggleKioskActive,
  deleteKiosk,
  createShift,
  assignEmployeeShift,
} from '@/actions/attendance-settings';

interface Props {
  settings: any;
  biometricDevices: any[];
  officeLocations: any[];
  kiosks: any[];
  shifts: any[];
  employees: any[];
}

export default function AttendanceSettingsClient({
  settings,
  biometricDevices,
  officeLocations,
  kiosks,
  shifts,
  employees,
}: Props) {
  // General tab state
  const [methods, setMethods] = useState<string[]>(settings?.enabledMethods || ['biometric', 'app', 'kiosk']);
  const [defaultRadius, setDefaultRadius] = useState<number>(settings?.defaultGeofenceRadiusM || 2000);
  const [isSavingGeneral, setIsSavingGeneral] = useState(false);

  // Biometric form state
  const [deviceName, setDeviceName] = useState('');
  const [vendor, setVendor] = useState<'hikvision' | 'zkteco' | 'essl' | 'suprema' | 'other'>('hikvision');
  const [connectionMode, setConnectionMode] = useState<'poll' | 'live_stream' | 'push'>('poll');
  const [host, setHost] = useState('');
  const [port, setPort] = useState('80');
  const [username, setUsername] = useState('admin');
  const [password, setPassword] = useState('');
  const [pollInterval, setPollInterval] = useState('300');
  const [isCreatingDevice, setIsCreatingDevice] = useState(false);
  const [testingDeviceId, setTestingDeviceId] = useState<string | null>(null);
  const [testResult, setTestResult] = useState<{ id?: string; success: boolean; message: string } | null>(null);
  const [copiedToken, setCopiedToken] = useState<string | null>(null);

  // Geofence form state
  const [locName, setLocName] = useState('');
  const [latitude, setLatitude] = useState('');
  const [longitude, setLongitude] = useState('');
  const [locRadius, setLocRadius] = useState('2000');
  const [isGettingLocation, setIsGettingLocation] = useState(false);

  // Kiosk form state
  const [kioskName, setKioskName] = useState('');
  const [kioskLocId, setKioskLocId] = useState(officeLocations[0]?.id || '');
  const [checkInMethod, setCheckInMethod] = useState<'qr' | 'pin' | 'tap'>('pin');

  // Shift form state
  const [shiftName, setShiftName] = useState('');
  const [startTime, setStartTime] = useState('09:00');
  const [endTime, setEndTime] = useState('18:00');
  const [graceMinutes, setGraceMinutes] = useState('15');

  // Assign shift state
  const [selectedEmp, setSelectedEmp] = useState(employees[0]?.id || '');
  const [selectedShift, setSelectedShift] = useState(shifts[0]?.id || '');

  const toggleMethod = (m: string) => {
    setMethods((prev) => (prev.includes(m) ? prev.filter((item) => item !== m) : [...prev, m]));
  };

  const handleSaveGeneral = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSavingGeneral(true);
    await saveGeneralSettings(methods, defaultRadius);
    setIsSavingGeneral(false);
    alert('General settings saved successfully!');
  };

  const handleAddBiometric = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsCreatingDevice(true);
    const res = await createBiometricDevice({
      name: deviceName,
      vendor,
      connectionMode,
      host,
      port: parseInt(port) || 80,
      username,
      password,
      pollIntervalSeconds: parseInt(pollInterval) || 300,
    });
    setIsCreatingDevice(false);

    if (res.success) {
      setDeviceName('');
      setHost('');
      setPassword('');
      alert('Biometric Device registered successfully!');
    } else {
      alert(res.error || 'Failed to add device');
    }
  };

  const handleTestConnection = async (deviceId?: string) => {
    const targetId = deviceId || '';
    setTestingDeviceId(targetId || 'new');
    setTestResult(null);

    const res = await testDeviceConnection(targetId, !targetId ? {
      host,
      port: parseInt(port) || 80,
      username,
      password,
    } : undefined);

    setTestingDeviceId(null);
    setTestResult({ id: targetId || 'new', success: res.success, message: res.message });
  };

  const handleGetCurrentLocation = () => {
    if (!navigator.geolocation) {
      alert('Geolocation is not supported by your browser');
      return;
    }
    setIsGettingLocation(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setLatitude(pos.coords.latitude.toFixed(6));
        setLongitude(pos.coords.longitude.toFixed(6));
        setIsGettingLocation(false);
      },
      (err) => {
        setIsGettingLocation(false);
        alert(`Failed to get location: ${err.message}`);
      }
    );
  };

  const handleAddLocation = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!latitude || !longitude) return alert('Latitude and Longitude are required');
    const res = await addOfficeLocation({
      name: locName,
      latitude: parseFloat(latitude),
      longitude: parseFloat(longitude),
      radiusMeters: parseInt(locRadius) || 2000,
    });
    if (res.success) {
      setLocName('');
      setLatitude('');
      setLongitude('');
      alert('Office Location added successfully!');
    }
  };

  const handleAddKiosk = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!kioskLocId) return alert('Please select an office location first');
    const res = await createKiosk({
      name: kioskName,
      officeLocationId: kioskLocId,
      checkInMethod,
    });
    if (res.success) {
      setKioskName('');
      alert(`Kiosk created! Pairing Code: ${res.pairingCode}`);
    }
  };

  const handleCreateShift = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await createShift({
      name: shiftName,
      startTime,
      endTime,
      graceMinutes: parseInt(graceMinutes) || 15,
    });
    if (res.success) {
      setShiftName('');
      alert('Shift template created!');
    }
  };

  const handleAssignShift = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedEmp || !selectedShift) return alert('Select employee and shift');
    const res = await assignEmployeeShift({
      employeeId: selectedEmp,
      shiftId: selectedShift,
      daysOfWeek: [1, 2, 3, 4, 5], // Mon-Fri
    });
    if (res.success) alert('Shift assigned for Mon-Fri!');
  };

  const copyToClipboard = (text: string, label: string) => {
    navigator.clipboard.writeText(text);
    setCopiedToken(label);
    setTimeout(() => setCopiedToken(null), 2000);
  };

  return (
    <div className="flex-1 space-y-6 p-8 pt-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-3xl font-bold tracking-tight">Attendance Settings</h2>
          <p className="text-muted-foreground">
            Configure multi-source capture (Hikvision biometric devices, kiosks, geofencing, & shifts).
          </p>
        </div>
      </div>

      <Tabs defaultValue="biometric" className="w-full">
        <TabsList className="grid w-full grid-cols-5 max-w-4xl">
          <TabsTrigger value="general" className="flex items-center gap-2">
            <Settings className="h-4 w-4" /> General
          </TabsTrigger>
          <TabsTrigger value="biometric" className="flex items-center gap-2">
            <Fingerprint className="h-4 w-4" /> Biometrics
          </TabsTrigger>
          <TabsTrigger value="kiosks" className="flex items-center gap-2">
            <Tablet className="h-4 w-4" /> Kiosks
          </TabsTrigger>
          <TabsTrigger value="locations" className="flex items-center gap-2">
            <MapPin className="h-4 w-4" /> Geofence
          </TabsTrigger>
          <TabsTrigger value="shifts" className="flex items-center gap-2">
            <Clock className="h-4 w-4" /> Shifts
          </TabsTrigger>
        </TabsList>

        {/* 1. GENERAL TAB */}
        <TabsContent value="general" className="mt-6 space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Enabled Attendance Capture Channels</CardTitle>
              <CardDescription>
                Select which sources employees can check in through.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleSaveGeneral} className="space-y-6">
                <div className="grid gap-4 md:grid-cols-3">
                  <div
                    onClick={() => toggleMethod('biometric')}
                    className={`cursor-pointer rounded-lg border p-4 transition-colors ${
                      methods.includes('biometric')
                        ? 'border-primary bg-primary/5'
                        : 'border-muted bg-card'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <Fingerprint className="h-6 w-6 text-primary" />
                      <input
                        type="checkbox"
                        checked={methods.includes('biometric')}
                        onChange={() => {}}
                        className="h-4 w-4"
                      />
                    </div>
                    <h3 className="mt-3 font-semibold">Biometric Hardware</h3>
                    <p className="text-xs text-muted-foreground mt-1">
                      Hikvision, ZKTeco fingerprint or facial recognition terminals.
                    </p>
                  </div>

                  <div
                    onClick={() => toggleMethod('app')}
                    className={`cursor-pointer rounded-lg border p-4 transition-colors ${
                      methods.includes('app')
                        ? 'border-primary bg-primary/5'
                        : 'border-muted bg-card'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <Navigation className="h-6 w-6 text-emerald-500" />
                      <input
                        type="checkbox"
                        checked={methods.includes('app')}
                        onChange={() => {}}
                        className="h-4 w-4"
                      />
                    </div>
                    <h3 className="mt-3 font-semibold">Mobile App (Geofenced)</h3>
                    <p className="text-xs text-muted-foreground mt-1">
                      Employees check in via app GPS within office radius.
                    </p>
                  </div>

                  <div
                    onClick={() => toggleMethod('kiosk')}
                    className={`cursor-pointer rounded-lg border p-4 transition-colors ${
                      methods.includes('kiosk')
                        ? 'border-primary bg-primary/5'
                        : 'border-muted bg-card'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <Tablet className="h-6 w-6 text-purple-500" />
                      <input
                        type="checkbox"
                        checked={methods.includes('kiosk')}
                        onChange={() => {}}
                        className="h-4 w-4"
                      />
                    </div>
                    <h3 className="mt-3 font-semibold">Office Kiosks</h3>
                    <p className="text-xs text-muted-foreground mt-1">
                      Shared tablet at entrance for PIN / QR code / Tap check-in.
                    </p>
                  </div>
                </div>

                <div className="max-w-md space-y-2 pt-4 border-t">
                  <Label htmlFor="defaultRadius">Default Geofence Radius (Meters)</Label>
                  <Input
                    id="defaultRadius"
                    type="number"
                    value={defaultRadius}
                    onChange={(e) => setDefaultRadius(parseInt(e.target.value) || 2000)}
                  />
                  <p className="text-xs text-muted-foreground">
                    Mobile check-ins beyond this radius auto-convert into Short Leave requests (default: 2000m / 2km).
                  </p>
                </div>

                <Button type="submit" disabled={isSavingGeneral}>
                  {isSavingGeneral ? 'Saving...' : 'Save General Settings'}
                </Button>
              </form>
            </CardContent>
          </Card>
        </TabsContent>

        {/* 2. BIOMETRIC DEVICES TAB (PRIMARY FOCUS) */}
        <TabsContent value="biometric" className="mt-6 space-y-6">
          <div className="grid gap-6 md:grid-cols-3">
            {/* Left Col: Device List */}
            <div className="md:col-span-2 space-y-4">
              <Card>
                <CardHeader className="flex flex-row items-center justify-between">
                  <div>
                    <CardTitle>Registered Biometric Devices</CardTitle>
                    <CardDescription>
                      Connected Hikvision fingerprint & face terminals.
                    </CardDescription>
                  </div>
                  <Badge variant="outline" className="gap-1">
                    <Radio className="h-3 w-3 text-emerald-500 animate-pulse" />
                    {biometricDevices.filter((d) => d.status === 'active').length} / {biometricDevices.length} Online
                  </Badge>
                </CardHeader>
                <CardContent className="space-y-4">
                  {biometricDevices.length === 0 ? (
                    <div className="p-8 text-center border border-dashed rounded-lg text-muted-foreground">
                      <Fingerprint className="h-10 w-10 mx-auto mb-2 text-muted-foreground/50" />
                      <p className="font-medium">No Biometric Devices Configured</p>
                      <p className="text-xs mt-1">Add your Hikvision device using the form on the right.</p>
                    </div>
                  ) : (
                    biometricDevices.map((device) => (
                      <div
                        key={device.id}
                        className="border rounded-lg p-4 space-y-3 bg-card hover:shadow-sm transition-shadow"
                      >
                        <div className="flex items-start justify-between">
                          <div>
                            <div className="flex items-center gap-2">
                              <h4 className="font-semibold text-base">{device.name}</h4>
                              <Badge
                                variant={device.status === 'active' ? 'default' : 'destructive'}
                                className="capitalize"
                              >
                                {device.status === 'active' ? (
                                  <CheckCircle2 className="h-3 w-3 mr-1" />
                                ) : (
                                  <XCircle className="h-3 w-3 mr-1" />
                                )}
                                {device.status}
                              </Badge>
                              <Badge variant="outline" className="capitalize text-xs">
                                {device.vendor} ({device.connectionMode})
                              </Badge>
                            </div>
                            <p className="text-xs text-muted-foreground mt-1">
                              Host: {device.host || 'N/A'}:{device.port || 80} | Poll Interval: {device.pollIntervalSeconds}s
                            </p>
                          </div>

                          <div className="flex items-center gap-2">
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => handleTestConnection(device.id)}
                              disabled={testingDeviceId === device.id}
                            >
                              <RefreshCw
                                className={`h-3.5 w-3.5 mr-1 ${
                                  testingDeviceId === device.id ? 'animate-spin' : ''
                                }`}
                              />
                              Test
                            </Button>
                            <Button
                              size="sm"
                              variant="ghost"
                              className="text-red-500 hover:text-red-700"
                              onClick={() => deleteBiometricDevice(device.id)}
                            >
                              <Trash2 className="h-4 w-4" />
                            </Button>
                          </div>
                        </div>

                        {/* Connection Tokens & Webhook links */}
                        <div className="bg-muted/40 rounded p-2 text-xs space-y-1 font-mono">
                          <div className="flex items-center justify-between">
                            <span className="text-muted-foreground">Sync Token (Agent Auth):</span>
                            <div className="flex items-center gap-1">
                              <span>{device.syncToken}</span>
                              <Button
                                size="icon"
                                variant="ghost"
                                className="h-5 w-5"
                                onClick={() => copyToClipboard(device.syncToken, device.id)}
                              >
                                <Copy className="h-3 w-3" />
                              </Button>
                            </div>
                          </div>
                          {device.webhookToken && (
                            <div className="flex items-center justify-between border-t pt-1">
                              <span className="text-muted-foreground">Push Webhook:</span>
                              <span className="truncate max-w-xs text-primary">
                                /api/attendance/webhook/{device.webhookToken.substring(0, 8)}...
                              </span>
                            </div>
                          )}
                        </div>

                        <div className="text-[11px] text-muted-foreground flex justify-between pt-1">
                          <span>
                            Last Synced:{' '}
                            {device.lastSyncedAt
                              ? new Date(device.lastSyncedAt).toLocaleString()
                              : 'Never'}
                          </span>
                          <span>{copiedToken === device.id ? '✓ Token Copied!' : ''}</span>
                        </div>
                      </div>
                    ))
                  )}

                  {testResult && (
                    <div
                      className={`p-3 rounded-md text-sm border flex items-center gap-2 ${
                        testResult.success
                          ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                          : 'bg-red-50 text-red-800 border-red-200'
                      }`}
                    >
                      {testResult.success ? (
                        <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />
                      ) : (
                        <AlertTriangle className="h-4 w-4 text-red-600 shrink-0" />
                      )}
                      <span>{testResult.message}</span>
                    </div>
                  )}
                </CardContent>
              </Card>
            </div>

            {/* Right Col: Add Device Form */}
            <div>
              <Card>
                <CardHeader>
                  <CardTitle className="text-lg">Add Biometric Device</CardTitle>
                  <CardDescription>Register Hikvision or ZKTeco device.</CardDescription>
                </CardHeader>
                <CardContent>
                  <form onSubmit={handleAddBiometric} className="space-y-4">
                    <div className="space-y-1">
                      <Label htmlFor="dName">Device Name</Label>
                      <Input
                        id="dName"
                        placeholder="e.g. Front Door Hikvision Scanner"
                        value={deviceName}
                        onChange={(e) => setDeviceName(e.target.value)}
                        required
                      />
                    </div>

                    <div className="grid grid-cols-2 gap-2">
                      <div className="space-y-1">
                        <Label htmlFor="dVendor">Vendor</Label>
                        <select
                          id="dVendor"
                          value={vendor}
                          onChange={(e: any) => setVendor(e.target.value)}
                          className="w-full h-9 rounded-md border bg-background px-3 text-sm"
                        >
                          <option value="hikvision">Hikvision (ISAPI)</option>
                          <option value="zkteco">ZKTeco (ADMS)</option>
                          <option value="essl">eSSL</option>
                          <option value="other">Other</option>
                        </select>
                      </div>

                      <div className="space-y-1">
                        <Label htmlFor="dMode">Connection Mode</Label>
                        <select
                          id="dMode"
                          value={connectionMode}
                          onChange={(e: any) => setConnectionMode(e.target.value)}
                          className="w-full h-9 rounded-md border bg-background px-3 text-sm"
                        >
                          <option value="poll">Poll (Periodic)</option>
                          <option value="live_stream">Live Stream</option>
                          <option value="push">Push (Webhook)</option>
                        </select>
                      </div>
                    </div>

                    <div className="grid grid-cols-3 gap-2">
                      <div className="col-span-2 space-y-1">
                        <Label htmlFor="dHost">Host IP / Name</Label>
                        <Input
                          id="dHost"
                          placeholder="192.168.1.100"
                          value={host}
                          onChange={(e) => setHost(e.target.value)}
                        />
                      </div>
                      <div className="space-y-1">
                        <Label htmlFor="dPort">Port</Label>
                        <Input
                          id="dPort"
                          placeholder="80"
                          value={port}
                          onChange={(e) => setPort(e.target.value)}
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-2">
                      <div className="space-y-1">
                        <Label htmlFor="dUser">Username</Label>
                        <Input
                          id="dUser"
                          placeholder="admin"
                          value={username}
                          onChange={(e) => setUsername(e.target.value)}
                        />
                      </div>
                      <div className="space-y-1">
                        <Label htmlFor="dPass">Password</Label>
                        <Input
                          id="dPass"
                          type="password"
                          placeholder="••••••••"
                          value={password}
                          onChange={(e) => setPassword(e.target.value)}
                        />
                      </div>
                    </div>

                    <div className="space-y-1">
                      <Label htmlFor="dInterval">Poll Interval (Seconds)</Label>
                      <Input
                        id="dInterval"
                        type="number"
                        value={pollInterval}
                        onChange={(e) => setPollInterval(e.target.value)}
                      />
                    </div>

                    <div className="pt-2 space-y-2">
                      <Button type="submit" className="w-full" disabled={isCreatingDevice}>
                        <Plus className="h-4 w-4 mr-1" />
                        {isCreatingDevice ? 'Registering...' : 'Register Device'}
                      </Button>
                      <Button
                        type="button"
                        variant="outline"
                        className="w-full"
                        onClick={() => handleTestConnection()}
                        disabled={testingDeviceId === 'new' || !host}
                      >
                        {testingDeviceId === 'new' ? 'Testing Host...' : 'Test Connection'}
                      </Button>
                    </div>
                  </form>
                </CardContent>
              </Card>
            </div>
          </div>
        </TabsContent>

        {/* 3. KIOSKS TAB */}
        <TabsContent value="kiosks" className="mt-6 space-y-6">
          <div className="grid gap-6 md:grid-cols-3">
            <div className="md:col-span-2">
              <Card>
                <CardHeader>
                  <CardTitle>Registered Office Kiosks</CardTitle>
                  <CardDescription>
                    Shared tablets installed at office entrances for PIN/QR check-in.
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  {kiosks.length === 0 ? (
                    <p className="text-center py-6 text-sm text-muted-foreground">
                      No kiosks registered. Create one to enable shared tablet check-in.
                    </p>
                  ) : (
                    kiosks.map((k) => (
                      <div
                        key={k.id}
                        className="flex items-center justify-between border p-4 rounded-lg bg-card"
                      >
                        <div>
                          <div className="flex items-center gap-2">
                            <h4 className="font-semibold">{k.name}</h4>
                            <Badge variant={k.isActive ? 'default' : 'secondary'}>
                              {k.isActive ? 'Active' : 'Disabled'}
                            </Badge>
                            <Badge variant="outline" className="uppercase text-xs">
                              {k.checkInMethod}
                            </Badge>
                          </div>
                          <p className="text-xs text-muted-foreground mt-1">
                            Pairing Code:{' '}
                            <span className="font-mono font-bold text-primary">
                              {k.pairingCode || 'Paired'}
                            </span>
                          </p>
                        </div>

                        <div className="flex items-center gap-2">
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => toggleKioskActive(k.id, !k.isActive)}
                          >
                            {k.isActive ? 'Disable' : 'Enable'}
                          </Button>
                          <Button
                            size="sm"
                            variant="ghost"
                            className="text-red-500"
                            onClick={() => deleteKiosk(k.id)}
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </div>
                      </div>
                    ))
                  )}
                </CardContent>
              </Card>
            </div>

            <div>
              <Card>
                <CardHeader>
                  <CardTitle>Add Office Kiosk</CardTitle>
                </CardHeader>
                <CardContent>
                  <form onSubmit={handleAddKiosk} className="space-y-4">
                    <div className="space-y-1">
                      <Label htmlFor="kName">Kiosk Name</Label>
                      <Input
                        id="kName"
                        placeholder="Main Lobby Tablet"
                        value={kioskName}
                        onChange={(e) => setKioskName(e.target.value)}
                        required
                      />
                    </div>

                    <div className="space-y-1">
                      <Label htmlFor="kLoc">Office Location</Label>
                      <select
                        id="kLoc"
                        value={kioskLocId}
                        onChange={(e) => setKioskLocId(e.target.value)}
                        className="w-full h-9 rounded-md border bg-background px-3 text-sm"
                      >
                        {officeLocations.map((loc) => (
                          <option key={loc.id} value={loc.id}>
                            {loc.name}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="space-y-1">
                      <Label htmlFor="kMethod">Check-In Method</Label>
                      <select
                        id="kMethod"
                        value={checkInMethod}
                        onChange={(e: any) => setCheckInMethod(e.target.value)}
                        className="w-full h-9 rounded-md border bg-background px-3 text-sm"
                      >
                        <option value="pin">PIN Entry</option>
                        <option value="qr">QR Code Scan</option>
                        <option value="tap">Tap Name List</option>
                      </select>
                    </div>

                    <Button type="submit" className="w-full">
                      Generate Pairing Code
                    </Button>
                  </form>
                </CardContent>
              </Card>
            </div>
          </div>
        </TabsContent>

        {/* 4. GEOFENCE LOCATIONS TAB */}
        <TabsContent value="locations" className="mt-6 space-y-6">
          <div className="grid gap-6 md:grid-cols-3">
            <div className="md:col-span-2">
              <Card>
                <CardHeader>
                  <CardTitle>Office Geofence Locations</CardTitle>
                  <CardDescription>
                    Define office GPS coordinates and allowed radius for mobile check-in.
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  {officeLocations.length === 0 ? (
                    <p className="text-center py-6 text-sm text-muted-foreground">
                      No office locations defined. Add one using the form on the right.
                    </p>
                  ) : (
                    officeLocations.map((loc) => (
                      <div
                        key={loc.id}
                        className="flex items-center justify-between border p-4 rounded-lg bg-card"
                      >
                        <div>
                          <h4 className="font-semibold">{loc.name}</h4>
                          <p className="text-xs text-muted-foreground mt-1">
                            GPS: {loc.latitude}, {loc.longitude} | Radius: {loc.radiusMeters}m
                          </p>
                        </div>
                        <Button
                          size="sm"
                          variant="ghost"
                          className="text-red-500"
                          onClick={() => deleteOfficeLocation(loc.id)}
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    ))
                  )}
                </CardContent>
              </Card>
            </div>

            <div>
              <Card>
                <CardHeader>
                  <CardTitle>Add Location</CardTitle>
                </CardHeader>
                <CardContent>
                  <form onSubmit={handleAddLocation} className="space-y-4">
                    <div className="space-y-1">
                      <Label htmlFor="locName">Location Name</Label>
                      <Input
                        id="locName"
                        placeholder="Headquarters Office"
                        value={locName}
                        onChange={(e) => setLocName(e.target.value)}
                        required
                      />
                    </div>

                    <div className="grid grid-cols-2 gap-2">
                      <div className="space-y-1">
                        <Label htmlFor="lat">Latitude</Label>
                        <Input
                          id="lat"
                          placeholder="6.9271"
                          value={latitude}
                          onChange={(e) => setLatitude(e.target.value)}
                          required
                        />
                      </div>
                      <div className="space-y-1">
                        <Label htmlFor="lon">Longitude</Label>
                        <Input
                          id="lon"
                          placeholder="79.8612"
                          value={longitude}
                          onChange={(e) => setLongitude(e.target.value)}
                          required
                        />
                      </div>
                    </div>

                    <Button
                      type="button"
                      variant="outline"
                      className="w-full"
                      onClick={handleGetCurrentLocation}
                      disabled={isGettingLocation}
                    >
                      <Navigation className="h-4 w-4 mr-1 text-emerald-500" />
                      {isGettingLocation ? 'Detecting GPS...' : 'Use My Current Location'}
                    </Button>

                    <div className="space-y-1">
                      <Label htmlFor="radius">Radius (Meters)</Label>
                      <Input
                        id="radius"
                        type="number"
                        value={locRadius}
                        onChange={(e) => setLocRadius(e.target.value)}
                      />
                    </div>

                    <Button type="submit" className="w-full">
                      Add Geofence Location
                    </Button>
                  </form>
                </CardContent>
              </Card>
            </div>
          </div>
        </TabsContent>

        {/* 5. SHIFTS TAB */}
        <TabsContent value="shifts" className="mt-6 space-y-6">
          <div className="grid gap-6 md:grid-cols-2">
            {/* Create Shift */}
            <Card>
              <CardHeader>
                <CardTitle>Create Shift Template</CardTitle>
                <CardDescription>
                  Define working hours and grace period for attendance status calculation.
                </CardDescription>
              </CardHeader>
              <CardContent>
                <form onSubmit={handleCreateShift} className="space-y-4">
                  <div className="space-y-1">
                    <Label htmlFor="sName">Shift Name</Label>
                    <Input
                      id="sName"
                      placeholder="Regular Shift (9 AM - 6 PM)"
                      value={shiftName}
                      onChange={(e) => setShiftName(e.target.value)}
                      required
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    <div className="space-y-1">
                      <Label htmlFor="sStart">Start Time</Label>
                      <Input
                        id="sStart"
                        type="time"
                        value={startTime}
                        onChange={(e) => setStartTime(e.target.value)}
                        required
                      />
                    </div>
                    <div className="space-y-1">
                      <Label htmlFor="sEnd">End Time</Label>
                      <Input
                        id="sEnd"
                        type="time"
                        value={endTime}
                        onChange={(e) => setEndTime(e.target.value)}
                        required
                      />
                    </div>
                  </div>

                  <div className="space-y-1">
                    <Label htmlFor="sGrace">Grace Period (Minutes)</Label>
                    <Input
                      id="sGrace"
                      type="number"
                      value={graceMinutes}
                      onChange={(e) => setGraceMinutes(e.target.value)}
                    />
                  </div>

                  <Button type="submit" className="w-full">
                    Create Shift Template
                  </Button>
                </form>

                <div className="mt-6 space-y-2 border-t pt-4">
                  <h4 className="font-semibold text-sm">Existing Shift Templates</h4>
                  {shifts.map((s) => (
                    <div
                      key={s.id}
                      className="flex items-center justify-between text-xs border p-2 rounded"
                    >
                      <span className="font-medium">{s.name}</span>
                      <span className="text-muted-foreground">
                        {s.startTime} - {s.endTime} (Grace: {s.graceMinutes}m)
                      </span>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>

            {/* Assign Shift */}
            <Card>
              <CardHeader>
                <CardTitle>Assign Shift to Employee</CardTitle>
                <CardDescription>Set weekly shift pattern per employee.</CardDescription>
              </CardHeader>
              <CardContent>
                <form onSubmit={handleAssignShift} className="space-y-4">
                  <div className="space-y-1">
                    <Label htmlFor="aEmp">Employee</Label>
                    <select
                      id="aEmp"
                      value={selectedEmp}
                      onChange={(e) => setSelectedEmp(e.target.value)}
                      className="w-full h-9 rounded-md border bg-background px-3 text-sm"
                    >
                      {employees.map((emp) => (
                        <option key={emp.id} value={emp.id}>
                          {emp.firstName} {emp.lastName} ({emp.department || 'General'})
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="space-y-1">
                    <Label htmlFor="aShift">Shift Template</Label>
                    <select
                      id="aShift"
                      value={selectedShift}
                      onChange={(e) => setSelectedShift(e.target.value)}
                      className="w-full h-9 rounded-md border bg-background px-3 text-sm"
                    >
                      {shifts.map((s) => (
                        <option key={s.id} value={s.id}>
                          {s.name} ({s.startTime} - {s.endTime})
                        </option>
                      ))}
                    </select>
                  </div>

                  <Button type="submit" className="w-full">
                    Assign Shift (Mon - Fri)
                  </Button>
                </form>
              </CardContent>
            </Card>
          </div>
        </TabsContent>
      </Tabs>
    </div>
  );
}
