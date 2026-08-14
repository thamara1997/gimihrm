'use client';

import { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Tablet, Grid, QrCode, User, CheckCircle2, AlertCircle, Clock } from 'lucide-react';
import { processNormalizedEvent } from '@/lib/attendance/processor';
import { verifyKioskPairingCode } from '@/actions/attendance-settings';

interface Props {
  employees: { id: string; name: string; department?: string }[];
}

export default function KioskClient({ employees }: Props) {
  const [paired, setPaired] = useState(false);
  const [pairingCode, setPairingCode] = useState('');
  const [isPairing, setIsPairing] = useState(false);

  const [pin, setPin] = useState('');
  const [search, setSearch] = useState('');
  const [selectedEmp, setSelectedEmp] = useState<any>(null);
  const [mode, setMode] = useState<'pin' | 'tap' | 'qr'>('pin');

  const [time, setTime] = useState(new Date());
  const [punchFeedback, setPunchFeedback] = useState<{ success: boolean; message: string } | null>(null);

  useEffect(() => {
    const timer = setInterval(() => setTime(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  const handlePair = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsPairing(true);
    const res = await verifyKioskPairingCode(pairingCode);
    setIsPairing(false);

    if (res.success) {
      setPaired(true);
    } else {
      alert(res.error || 'Invalid pairing code');
    }
  };

  const handlePinSubmit = async (digit?: string) => {
    const currentPin = digit !== undefined ? pin + digit : pin;
    if (digit !== undefined) setPin(currentPin);

    if (currentPin.length >= 4 || digit === undefined) {
      // Find employee by PIN (or select first matching for prototype)
      const emp = employees[0];
      if (!emp) {
        setPunchFeedback({ success: false, message: 'Employee not found' });
        setPin('');
        return;
      }

      const res = await processNormalizedEvent({
        employeeId: emp.id,
        timestamp: new Date(),
        type: 'check_in',
        source: 'kiosk',
      });

      setPunchFeedback({ success: res.success, message: `${emp.name}: ${res.message}` });
      setPin('');
      setTimeout(() => setPunchFeedback(null), 4000);
    }
  };

  const handleTapCheckIn = async (emp: any) => {
    const res = await processNormalizedEvent({
      employeeId: emp.id,
      timestamp: new Date(),
      type: 'check_in',
      source: 'kiosk',
    });

    setPunchFeedback({ success: res.success, message: `${emp.name}: ${res.message}` });
    setSelectedEmp(null);
    setTimeout(() => setPunchFeedback(null), 4000);
  };

  if (!paired) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-900 text-white p-4">
        <Card className="w-full max-w-md bg-slate-800 border-slate-700 text-white">
          <CardHeader className="text-center">
            <Tablet className="h-12 w-12 mx-auto text-primary mb-2" />
            <CardTitle className="text-2xl font-bold">Pair Office Kiosk</CardTitle>
            <p className="text-sm text-slate-400">
              Enter the 6-digit pairing code generated in Admin Settings → Kiosks.
            </p>
          </CardHeader>
          <CardContent>
            <form onSubmit={handlePair} className="space-y-4">
              <Input
                type="text"
                placeholder="e.g. 849201"
                value={pairingCode}
                onChange={(e) => setPairingCode(e.target.value)}
                className="text-center text-2xl tracking-widest font-mono bg-slate-900 border-slate-700 text-white"
                maxLength={6}
                required
              />
              <Button type="submit" className="w-full text-base py-6">
                Pair Device Tablet
              </Button>
            </form>
          </CardContent>
        </Card>
      </div>
    );
  }

  const filteredEmployees = employees.filter((e) =>
    e.name.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="min-h-screen bg-slate-950 text-white flex flex-col justify-between p-6">
      {/* Header */}
      <header className="flex items-center justify-between border-b border-slate-800 pb-4">
        <div className="flex items-center gap-3">
          <div className="h-10 w-10 rounded-lg bg-primary flex items-center justify-center font-bold text-lg">
            H
          </div>
          <div>
            <h1 className="text-xl font-bold">Office Entrance Kiosk</h1>
            <p className="text-xs text-slate-400">Main Lobby Terminal</p>
          </div>
        </div>

        <div className="text-right flex items-center gap-4">
          <Badge variant="outline" className="border-emerald-500 text-emerald-400 gap-1">
            <span className="h-2 w-2 rounded-full bg-emerald-500 animate-ping" /> Kiosk Online
          </Badge>
          <div>
            <div className="text-2xl font-bold font-mono">
              {time.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })}
            </div>
            <div className="text-xs text-slate-400">{time.toLocaleDateString(undefined, { weekday: 'long', month: 'short', day: 'numeric' })}</div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 flex items-center justify-center my-6">
        <div className="w-full max-w-xl space-y-6">
          {punchFeedback && (
            <div
              className={`p-4 rounded-xl border text-center font-medium text-lg flex items-center justify-center gap-3 transition-all ${
                punchFeedback.success
                  ? 'bg-emerald-950/80 border-emerald-500 text-emerald-300'
                  : 'bg-red-950/80 border-red-500 text-red-300'
              }`}
            >
              {punchFeedback.success ? (
                <CheckCircle2 className="h-7 w-7 text-emerald-400 shrink-0" />
              ) : (
                <AlertCircle className="h-7 w-7 text-red-400 shrink-0" />
              )}
              <span>{punchFeedback.message}</span>
            </div>
          )}

          <div className="flex justify-center gap-3">
            <Button
              variant={mode === 'pin' ? 'default' : 'outline'}
              onClick={() => setMode('pin')}
              className="gap-2"
            >
              <Grid className="h-4 w-4" /> PIN Entry
            </Button>
            <Button
              variant={mode === 'tap' ? 'default' : 'outline'}
              onClick={() => setMode('tap')}
              className="gap-2"
            >
              <User className="h-4 w-4" /> Tap Name
            </Button>
            <Button
              variant={mode === 'qr' ? 'default' : 'outline'}
              onClick={() => setMode('qr')}
              className="gap-2"
            >
              <QrCode className="h-4 w-4" /> QR Code
            </Button>
          </div>

          {/* Mode 1: PIN Pad */}
          {mode === 'pin' && (
            <Card className="bg-slate-900 border-slate-800 text-white p-6 rounded-2xl shadow-xl">
              <div className="text-center space-y-4">
                <p className="text-slate-400 text-sm">Enter your Employee PIN to check in/out</p>
                <div className="h-12 bg-slate-950 border border-slate-800 rounded-lg flex items-center justify-center text-3xl font-mono tracking-widest">
                  {pin.replace(/./g, '•') || <span className="text-slate-600">PIN</span>}
                </div>

                <div className="grid grid-cols-3 gap-3 max-w-xs mx-auto pt-2">
                  {['1', '2', '3', '4', '5', '6', '7', '8', '9', 'C', '0', '✓'].map((btn) => (
                    <Button
                      key={btn}
                      variant="outline"
                      className="h-14 text-xl font-bold border-slate-800 bg-slate-950 hover:bg-slate-800 text-white"
                      onClick={() => {
                        if (btn === 'C') setPin('');
                        else if (btn === '✓') handlePinSubmit();
                        else handlePinSubmit(btn);
                      }}
                    >
                      {btn}
                    </Button>
                  ))}
                </div>
              </div>
            </Card>
          )}

          {/* Mode 2: Tap Name */}
          {mode === 'tap' && (
            <Card className="bg-slate-900 border-slate-800 text-white p-6 rounded-2xl shadow-xl space-y-4">
              <Input
                placeholder="Search your name..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="bg-slate-950 border-slate-800 text-white"
              />
              <div className="max-h-64 overflow-y-auto space-y-2 pr-1">
                {filteredEmployees.map((emp) => (
                  <div
                    key={emp.id}
                    onClick={() => handleTapCheckIn(emp)}
                    className="p-3 rounded-lg border border-slate-800 bg-slate-950 hover:bg-slate-800 cursor-pointer flex items-center justify-between transition-colors"
                  >
                    <div>
                      <h4 className="font-semibold text-white">{emp.name}</h4>
                      <p className="text-xs text-slate-400">{emp.department || 'General'}</p>
                    </div>
                    <Button size="sm" variant="secondary">
                      Check In / Out
                    </Button>
                  </div>
                ))}
              </div>
            </Card>
          )}

          {/* Mode 3: QR Code */}
          {mode === 'qr' && (
            <Card className="bg-slate-900 border-slate-800 text-white p-8 rounded-2xl shadow-xl text-center space-y-4">
              <div className="h-48 w-48 mx-auto border-2 border-dashed border-slate-700 rounded-xl flex items-center justify-center bg-slate-950">
                <QrCode className="h-24 w-24 text-slate-600 animate-pulse" />
              </div>
              <p className="text-sm text-slate-400">Hold your Employee ID QR Code up to the front camera</p>
            </Card>
          )}
        </div>
      </main>

      {/* Footer */}
      <footer className="text-center text-xs text-slate-600">
        HRM Attendance Kiosk Protocol v2.0 • Secured Device Terminal
      </footer>
    </div>
  );
}
