import { PageHeader } from '@/components/ui'

const SETTINGS = [
  { what: 'Who can approve professors', key: 'SUPER_ADMIN_EMAILS', file: 'backend/.env' },
  { what: 'AI that writes questions', key: 'GROQ_API_KEY', file: 'backend/.env' },
  { what: 'Outgoing email', key: 'SMTP_HOST, SMTP_PORT, SMTP_USERNAME, SMTP_PASSWORD, SMTP_FROM_EMAIL', file: 'backend/.env' },
  { what: 'Address used in quiz links', key: 'FRONTEND_URL', file: 'backend/.env' },
  { what: 'Google sign-in', key: 'GOOGLE_CLIENT_ID and NEXT_PUBLIC_GOOGLE_CLIENT_ID', file: 'backend/.env and frontend/.env.local' },
]

export default function SettingsPage() {
  return (
    <div className="space-y-6">
      <PageHeader title="Settings" description="Settings live in the server's environment files. Restart the server after changing them." />
      <div className="table-wrap">
        <table className="table">
          <thead><tr><th>Setting</th><th>Variable</th><th>File</th></tr></thead>
          <tbody>
            {SETTINGS.map((setting) => (
              <tr key={setting.what}>
                <td className="font-bold">{setting.what}</td>
                <td className="break-all">{setting.key}</td>
                <td className="text-muted">{setting.file}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}
