import { redirect } from 'next/navigation'
import AssetManagementSystem from '@/components/asset-management-system'
import { getAuthenticatedUser } from '@/lib/php-auth'

export default async function HomePage() {
  const user = await getAuthenticatedUser()
  if (!user) redirect('/login')
  return <AssetManagementSystem section="overview" user={user} />
}
