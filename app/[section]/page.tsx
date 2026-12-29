import { notFound, redirect } from 'next/navigation'
import AssetManagementSystem, { type Section } from '@/components/asset-management-system'
import { canAccessSection, getAuthenticatedUser } from '@/lib/php-auth'

const sections: Exclude<Section, 'overview'>[] = ['assets', 'schools', 'distributions', 'repairs', 'maintenance', 'locations', 'reports', 'settings', 'ict-assets', 'ict-maintenance', 'support-inbox']

export function generateStaticParams() {
  return sections.map((section) => ({ section }))
}

export default async function SectionPage({ params }: { params: Promise<{ section: string }> }) {
  const [{ section }, user] = await Promise.all([params, getAuthenticatedUser()])
  if (!sections.includes(section as Exclude<Section, 'overview'>)) notFound()
  if (!user) redirect('/login')
  if (!canAccessSection(user.role, section)) notFound()
  return <AssetManagementSystem section={section as Exclude<Section, 'overview'>} user={user} />
}
