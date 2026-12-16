import { redirect } from 'next/navigation'

// Todo vive ahora en /admin/deadlines.
export default function Page() {
  redirect('/admin/deadlines')
}
