import { redirect } from 'next/navigation';

export default function LiveAttendanceRedirect() {
  redirect('/admin/attendance');
}
