'use client';

import { useState, useEffect, useActionState } from 'react';
import { getOrganizationSettings, updateOrganizationSettings } from '@/actions/settings';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from '@/components/ui/card';
import { Plus, Trash2, Save, ImageIcon } from 'lucide-react';

export default function AdminSettingsPage() {
  const [isPending, setIsPending] = useState(true);
  const [settings, setSettings] = useState<any>(null);

  const [departments, setDepartments] = useState<string[]>([]);
  const [logoPreview, setLogoPreview] = useState<string | null>(null);
  const [faviconPreview, setFaviconPreview] = useState<string | null>(null);
  const [primaryColor, setPrimaryColor] = useState<string>('#0f172a');

  const [updateState, formAction, isUpdating] = useActionState(updateOrganizationSettings, undefined);

  useEffect(() => {
    async function loadSettings() {
      const data = await getOrganizationSettings();
      setSettings(data);
      setDepartments(data.departments || []);
      setLogoPreview(data.logoBase64);
      setFaviconPreview(data.faviconBase64);
      
      let color = data.primaryColor;
      if (color === '0.205 0 0' || color?.startsWith('oklch') || !color) {
        color = '#0f172a';
      }
      setPrimaryColor(color);

      setIsPending(false);
    }
    loadSettings();
  }, []);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>, type: 'logo' | 'favicon') => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onloadend = () => {
      const base64String = reader.result as string;
      if (type === 'logo') {
        setLogoPreview(base64String);
      } else {
        setFaviconPreview(base64String);
      }
    };
    reader.readAsDataURL(file);
  };

  const addDepartment = () => {
    setDepartments([...departments, 'New Department']);
  };

  const updateDepartment = (index: number, value: string) => {
    const newDeps = [...departments];
    newDeps[index] = value;
    setDepartments(newDeps);
  };

  const removeDepartment = (index: number) => {
    const newDeps = [...departments];
    newDeps.splice(index, 1);
    setDepartments(newDeps);
  };

  if (isPending) return <div className="p-8">Loading settings...</div>;

  return (
    <div className="flex flex-col gap-6 h-full w-full p-6">
      <div>
        <h1 className="text-3xl font-semibold tracking-tight">Organization Settings</h1>
        <p className="text-muted-foreground mt-1">Customize the branding and structure of your HRM platform.</p>
      </div>

      <form action={formAction}>
        <div className="grid gap-6">

          <Card>
            <CardHeader>
              <CardTitle>Branding & Identity</CardTitle>
              <CardDescription>Configure your company name, colors, and logos.</CardDescription>
            </CardHeader>
            <CardContent className="grid gap-6 md:grid-cols-2">
              <div className="grid gap-2">
                <label htmlFor="companyName" className="text-sm font-medium">Company Name</label>
                <Input id="companyName" name="companyName" defaultValue={settings.companyName} required />
              </div>
              <div className="grid gap-2">
                <label htmlFor="primaryColor" className="text-sm font-medium">Primary Theme Color</label>
                <div className="flex gap-2 items-center">
                  <Input
                    id="primaryColor"
                    name="primaryColor"
                    type="color"
                    value={primaryColor}
                    onChange={(e) => setPrimaryColor(e.target.value)}
                    className="w-16 p-1 h-10 cursor-pointer"
                  />
                  <span className="text-sm text-muted-foreground">Used for buttons, links, and accents.</span>
                </div>
              </div>

              <div className="grid gap-2">
                <label className="text-sm font-medium">Company Logo</label>
                <div className="flex items-center gap-4">
                  <div className="flex h-16 w-16 items-center justify-center rounded border border-dashed bg-muted">
                    {logoPreview ? (
                      <img src={logoPreview} alt="Logo preview" className="h-full w-full object-contain p-1" />
                    ) : (
                      <ImageIcon className="h-6 w-6 text-muted-foreground" />
                    )}
                  </div>
                  <Input type="file" accept="image/*" onChange={(e) => handleFileChange(e, 'logo')} />
                  <input type="hidden" name="logoBase64" value={logoPreview || ''} />
                </div>
              </div>

              <div className="grid gap-2">
                <label className="text-sm font-medium">Favicon (Browser Tab Icon)</label>
                <div className="flex items-center gap-4">
                  <div className="flex h-12 w-12 items-center justify-center rounded border border-dashed bg-muted">
                    {faviconPreview ? (
                      <img src={faviconPreview} alt="Favicon preview" className="h-full w-full object-contain p-1" />
                    ) : (
                      <ImageIcon className="h-6 w-6 text-muted-foreground" />
                    )}
                  </div>
                  <Input type="file" accept="image/*" onChange={(e) => handleFileChange(e, 'favicon')} />
                  <input type="hidden" name="faviconBase64" value={faviconPreview || ''} />
                </div>
              </div>

            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Departments</CardTitle>
              <CardDescription>Manage the list of departments available for employees.</CardDescription>
            </CardHeader>
            <CardContent className="grid gap-4">
              <input type="hidden" name="departments" value={JSON.stringify(departments)} />

              {departments.map((dept, idx) => (
                <div key={idx} className="flex items-center gap-2">
                  <Input
                    value={dept}
                    onChange={(e) => updateDepartment(idx, e.target.value)}
                    placeholder="Department Name"
                  />
                  <Button type="button" variant="ghost" size="icon" onClick={() => removeDepartment(idx)} className="text-destructive hover:text-destructive hover:bg-destructive/10">
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              ))}

              <Button type="button" variant="outline" className="w-fit mt-2" onClick={addDepartment}>
                <Plus className="h-4 w-4 mr-2" /> Add Department
              </Button>
            </CardContent>
          </Card>

          {updateState?.error && (
            <div className="p-3 bg-red-50 text-red-600 rounded-md text-sm font-medium">
              {updateState.error}
            </div>
          )}
          {updateState?.success && (
            <div className="p-3 bg-green-50 text-green-600 rounded-md text-sm font-medium">
              {updateState.message}
            </div>
          )}

          <div className="flex justify-end mb-10">
            <Button type="submit" disabled={isUpdating} className="w-32">
              {isUpdating ? 'Saving...' : (
                <>
                  <Save className="mr-2 h-4 w-4" /> Save
                </>
              )}
            </Button>
          </div>
        </div>
      </form>
    </div>
  );
}
