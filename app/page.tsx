import AssetManagementSystem from '@/components/asset-management-system'

export default async function HomePage({ searchParams }: { searchParams: Promise<{ role?: string }> }) {
  const { role } = await searchParams
  const selectedRole = role === 'store' || role === 'ict' ? role : 'admin'
  return <AssetManagementSystem section="overview" role={selectedRole} />
}
