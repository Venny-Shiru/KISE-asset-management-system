import { redirect } from 'next/navigation'
import LoginPage from '@/components/login-page'
import { getAuthenticatedUser } from '@/lib/php-auth'

export default async function LoginRoute() {
  if (await getAuthenticatedUser()) redirect('/')
  return <LoginPage />
}
