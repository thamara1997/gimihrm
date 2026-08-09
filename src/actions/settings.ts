'use server';

import { db } from '@/db';
import { organizationSettings } from '@/db/schema';
import { eq } from 'drizzle-orm';
import { revalidatePath } from 'next/cache';

export async function getOrganizationSettings() {
  try {
    const settings = await db.select().from(organizationSettings).limit(1);
    
    // If no settings exist yet, create a default row
    if (settings.length === 0) {
      const [newSettings] = await db.insert(organizationSettings).values({
        companyName: 'HRM System',
        primaryColor: '0.205 0 0', // Default shadcn primary
        departments: ['Engineering', 'HR', 'Sales', 'Marketing'],
      }).returning();
      return newSettings;
    }
    
    return settings[0];
  } catch (error) {
    console.error('Error fetching organization settings:', error);
    // Return safe defaults if DB fails
    return {
      id: '',
      companyName: 'HRM System',
      primaryColor: '0.205 0 0',
      logoBase64: null,
      faviconBase64: null,
      departments: ['Engineering', 'HR', 'Sales', 'Marketing'],
    };
  }
}

export async function updateOrganizationSettings(prevState: any, formData: FormData) {
  try {
    const companyName = formData.get('companyName') as string;
    const primaryColor = formData.get('primaryColor') as string;
    const logoBase64 = formData.get('logoBase64') as string | null;
    const faviconBase64 = formData.get('faviconBase64') as string | null;
    const departmentsJson = formData.get('departments') as string;

    if (!companyName || !primaryColor || !departmentsJson) {
      return { error: 'Company Name, Primary Color, and Departments are required.' };
    }

    const departments = JSON.parse(departmentsJson);

    const settings = await db.select().from(organizationSettings).limit(1);
    
    if (settings.length === 0) {
      await db.insert(organizationSettings).values({
        companyName,
        primaryColor,
        logoBase64,
        faviconBase64,
        departments,
      });
    } else {
      await db.update(organizationSettings)
        .set({
          companyName,
          primaryColor,
          logoBase64: logoBase64 || settings[0].logoBase64, // Keep existing if not provided
          faviconBase64: faviconBase64 || settings[0].faviconBase64,
          departments,
        })
        .where(eq(organizationSettings.id, settings[0].id));
    }

    revalidatePath('/', 'layout');

    return { success: true, message: 'Settings updated successfully!' };
  } catch (error) {
    console.error('Error updating settings:', error);
    return { error: 'Failed to update settings.' };
  }
}
