import { notFound } from 'next/navigation'
import AssetManagementSystem, { type Role } from '@/components/asset-management-system'

type Section = 'assets' | 'schools' | 'distributions' | 'repairs' | 'maintenance' | 'locations' | 'reports' | 'settings' | 'ict-assets' | 'ict-maintenance'
const sections: Section[] = ['assets', 'schools', 'distributions', 'repairs', 'maintenance', 'locations', 'reports', 'settings', 'ict-assets', 'ict-maintenance']

export function generateStaticParams() {
  return sections.map((section) => ({ section }))
}

export default async function SectionPage({ params, searchParams }: { params: Promise<{ section: string }>; searchParams: Promise<{ role?: string }> }) {
  const [{ section }, { role }] = await Promise.all([params, searchParams])
  if (!sections.includes(section as Section)) notFound()
  const selectedRole: Role = role === 'store' || role === 'ict' ? role : 'admin'
  return <AssetManagementSystem section={section as Section} role={selectedRole} />
}
