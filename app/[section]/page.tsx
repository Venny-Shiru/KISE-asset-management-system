import { notFound } from 'next/navigation'
import AssetManagementSystem from '@/components/asset-management-system'

type Section = 'assets' | 'schools' | 'distributions' | 'repairs' | 'maintenance' | 'locations' | 'reports' | 'settings'
const sections: Section[] = ['assets', 'schools', 'distributions', 'repairs', 'maintenance', 'locations', 'reports', 'settings']

export function generateStaticParams() {
  return sections.map((section) => ({ section }))
}

export default async function SectionPage({ params }: { params: Promise<{ section: string }> }) {
  const { section } = await params
  if (!sections.includes(section as Section)) notFound()
  return <AssetManagementSystem section={section as Section} />
}
